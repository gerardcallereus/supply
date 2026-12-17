import Peer, { DataConnection } from 'peerjs';
import { ClassroomConfig, StudentProgressUpdate } from '../types';

const ROOM_PREFIX = 'supply-smart-grid-aula-';

export type ClassroomMessage =
  | { type: 'join'; studentId: string; playerName: string }
  | { type: 'classroom_config'; config: ClassroomConfig }
  | { type: 'progress'; payload: StudentProgressUpdate }
  | { type: 'ping' }
  | { type: 'pong' };

export interface TeacherRoomController {
  destroy: () => void;
}

export interface StudentConnectionController {
  sendProgress: (payload: StudentProgressUpdate) => void;
  destroy: () => void;
  isConnected: () => boolean;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `SUP-${code}`;
}

export function generateSeed(): string {
  return `LLAVOR-${Math.floor(100000 + Math.random() * 900000)}`;
}

export function getOrCreateStudentId(): string {
  try {
    const existing = sessionStorage.getItem('supply_classroom_student_id');
    if (existing) return existing;
    const created = `stu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem('supply_classroom_student_id', created);
    return created;
  } catch {
    return `stu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function createTeacherRoom(
  config: ClassroomConfig,
  callbacks: {
    onReady: (peerId: string) => void;
    onError: (message: string) => void;
    onStudentUpdate: (update: StudentProgressUpdate) => void;
    onStudentDisconnected: (studentId: string) => void;
  }
): TeacherRoomController {
  const cleanCode = config.roomCode.trim().toUpperCase();
  const peerId = `${ROOM_PREFIX}${cleanCode}`;
  const peer = new Peer(peerId, { debug: 1 });
  const connToStudentId = new Map<DataConnection, string>();
  const studentToConn = new Map<string, DataConnection>();

  peer.on('open', (id) => {
    callbacks.onReady(id);
  });

  peer.on('error', (err: any) => {
    if (err?.type === 'unavailable-id') {
      callbacks.onError(`El codi d'aula "${cleanCode}" ja està en ús en aquest moment. Genera o escriu un altre codi.`);
    } else {
      callbacks.onError(`Error de connexió WebRTC: ${err?.message || err?.type || 'desconegut'}`);
    }
  });

  peer.on('connection', (conn) => {
    conn.on('open', () => {
      conn.send({ type: 'classroom_config', config } satisfies ClassroomMessage);
    });

    conn.on('data', (raw: any) => {
      const msg = raw as ClassroomMessage;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'join') {
        connToStudentId.set(conn, msg.studentId);
        studentToConn.set(msg.studentId, conn);
        if (conn.open) {
          conn.send({ type: 'classroom_config', config } satisfies ClassroomMessage);
        }
      } else if (msg.type === 'progress') {
        connToStudentId.set(conn, msg.payload.studentId);
        studentToConn.set(msg.payload.studentId, conn);
        callbacks.onStudentUpdate({
          ...msg.payload,
          connected: true,
          updatedAt: Date.now(),
        });
      } else if (msg.type === 'ping') {
        if (conn.open) conn.send({ type: 'pong' } satisfies ClassroomMessage);
      }
    });

    const handleDisconnect = () => {
      const sid = connToStudentId.get(conn);
      if (sid && studentToConn.get(sid) === conn) {
        studentToConn.delete(sid);
        callbacks.onStudentDisconnected(sid);
      }
      connToStudentId.delete(conn);
    };

    conn.on('close', handleDisconnect);
    conn.on('error', handleDisconnect);
  });

  return {
    destroy: () => {
      try {
        peer.destroy();
      } catch {
        // ignore
      }
    },
  };
}

export function connectToClassroom(
  roomCode: string,
  studentId: string,
  playerName: string,
  callbacks: {
    onConfigReceived: (config: ClassroomConfig) => void;
    onConnectionChange: (connected: boolean) => void;
    onError: (message: string) => void;
  }
): StudentConnectionController {
  const cleanCode = roomCode.trim().toUpperCase();
  const targetPeerId = `${ROOM_PREFIX}${cleanCode}`;
  const peer = new Peer({ debug: 1 });
  let activeConn: DataConnection | null = null;
  let configReceived = false;
  let destroyed = false;
  let latestPayload: StudentProgressUpdate | null = null;

  const timeout = setTimeout(() => {
    if (!configReceived && !destroyed) {
      callbacks.onError(`No s'ha pogut connectar amb l'aula "${cleanCode}". Comprova que el docent tingui la sala oberta.`);
    }
  }, 12000);

  const openConnection = () => {
    if (destroyed || !peer.open) return;
    const conn = peer.connect(targetPeerId, { reliable: true });
    activeConn = conn;

    conn.on('open', () => {
      callbacks.onConnectionChange(true);
      conn.send({ type: 'join', studentId, playerName } satisfies ClassroomMessage);
      if (latestPayload) {
        conn.send({ type: 'progress', payload: latestPayload } satisfies ClassroomMessage);
      }
    });

    conn.on('data', (raw: any) => {
      const msg = raw as ClassroomMessage;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'classroom_config') {
        clearTimeout(timeout);
        if (!configReceived) {
          configReceived = true;
          callbacks.onConfigReceived(msg.config);
        }
      }
    });

    conn.on('close', () => {
      callbacks.onConnectionChange(false);
    });

    conn.on('error', () => {
      callbacks.onConnectionChange(false);
    });
  };

  peer.on('open', () => {
    openConnection();
  });

  // Periodic keepalive & auto-reconnect if school Wi-Fi drops briefly
  const heartbeat = setInterval(() => {
    if (destroyed) return;
    if (activeConn && activeConn.open) {
      activeConn.send({ type: 'ping' } satisfies ClassroomMessage);
    } else if (configReceived && peer.open) {
      openConnection();
    }
  }, 10000);

  peer.on('error', (err: any) => {
    clearTimeout(timeout);
    if (!configReceived && !destroyed) {
      if (err?.type === 'peer-unavailable') {
        callbacks.onError(`No existeix cap sala activa amb el codi "${cleanCode}".`);
      } else {
        callbacks.onError(`Error de connexió amb l'aula: ${err?.message || err?.type || 'desconegut'}`);
      }
    }
    callbacks.onConnectionChange(false);
  });

  return {
    sendProgress: (payload: StudentProgressUpdate) => {
      latestPayload = payload;
      if (activeConn && activeConn.open) {
        activeConn.send({ type: 'progress', payload } satisfies ClassroomMessage);
      } else if (!destroyed && peer.open) {
        openConnection();
      }
    },
    isConnected: () => Boolean(activeConn && activeConn.open),
    destroy: () => {
      destroyed = true;
      clearTimeout(timeout);
      clearInterval(heartbeat);
      try {
        peer.destroy();
      } catch {
        // ignore
      }
    },
  };
}
