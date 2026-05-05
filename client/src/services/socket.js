import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  autoConnect: false,
});

export const connectSocket = () => {
  if (!socket.connected) {
    socket.connect();
  }
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};

export const joinStation = (stationId) => {
  socket.emit('join-station', stationId);
};

export const leaveStation = (stationId) => {
  socket.emit('leave-station', stationId);
};

export const onStationUpdate = (callback) => {
  socket.on('station-update', callback);
};

export const offStationUpdate = (callback) => {
  socket.off('station-update', callback);
};

export default socket;
