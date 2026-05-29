const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class NetworkManager {
  constructor() {
    this.chunkSize = 1024 * 1024; // 1MB chunks
    this.socket = null;
    this.server = null;
    this.startTime = null;
  }

  async startSourceMode(destIP, filePath, mainWindow) {
    return new Promise((resolve, reject) => {
      try {
        this.socket = net.connect(5555, destIP, () => {
          console.log(`Connected to destination PC at ${destIP}`);
          this.sendFile(filePath, mainWindow, resolve, reject);
        });

        this.socket.on('error', (error) => {
          console.error('Connection error:', error);
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  async startDestinationMode(mainWindow) {
    return new Promise((resolve, reject) => {
      try {
        this.server = net.createServer((socket) => {
          console.log('Client connected');
          this.receiveFile(socket, mainWindow, resolve, reject);
        });

        this.server.listen(5555, '0.0.0.0', () => {
          console.log('Listening for connections on port 5555');
          resolve('Listening for incoming connection...');
        });

        this.server.on('error', (error) => {
          console.error('Server error:', error);
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  sendFile(filePath, mainWindow, onSuccess, onError) {
    try {
      const fileSize = fs.statSync(filePath).size;
      const fileName = path.basename(filePath);
      const stream = fs.createReadStream(filePath, {
        highWaterMark: this.chunkSize,
      });

      let sentBytes = 0;
      this.startTime = Date.now();

      const header = {
        fileName: fileName,
        fileSize: fileSize,
        timestamp: Date.now(),
      };

      this.socket.write(JSON.stringify(header) + '\n');

      stream.on('data', (chunk) => {
        const checksum = crypto.createHash('md5').update(chunk).digest('hex');

        const packet = Buffer.concat([
          Buffer.from(checksum + ':', 'utf8'),
          chunk,
        ]);

        this.socket.write(packet);
        sentBytes += chunk.length;

        const elapsed = (Date.now() - this.startTime) / 1000;
        const speed = sentBytes / (1024 * 1024) / elapsed;
        const remaining = (fileSize - sentBytes) / (1024 * 1024) / speed;
        const progress = (sentBytes / fileSize) * 100;

        if (mainWindow) {
          mainWindow.webContents.send('transfer-progress', {
            percent: Math.min(progress, 99),
            sentMB: (sentBytes / 1024 / 1024).toFixed(2),
            totalMB: (fileSize / 1024 / 1024).toFixed(2),
            speedMBps: speed.toFixed(2),
            remainingSeconds: Math.ceil(remaining),
          });
        }
      });

      stream.on('end', () => {
        this.socket.write('END\n');
        onSuccess({
          success: true,
          bytesSent: sentBytes,
          duration: Date.now() - this.startTime,
        });
      });

      stream.on('error', onError);
    } catch (error) {
      onError(error);
    }
  }

  receiveFile(socket, mainWindow, onSuccess, onError) {
    try {
      let fileInfo = null;
      let receivedBytes = 0;
      let fileStream = null;
      let buffer = Buffer.alloc(0);
      this.startTime = Date.now();

      socket.on('data', (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);

        if (!fileInfo) {
          const newlineIndex = buffer.indexOf('\n');
          if (newlineIndex !== -1) {
            const headerStr = buffer.toString('utf8', 0, newlineIndex);
            fileInfo = JSON.parse(headerStr);

            const appPath = path.join(
              require('os').homedir(),
              'AppTransfer',
              fileInfo.fileName
            );

            require('fs-extra').ensureDirSync(path.dirname(appPath));
            fileStream = fs.createWriteStream(appPath);

            buffer = buffer.slice(newlineIndex + 1);
          }
        }

        if (fileInfo && fileStream) {
          this.processChunk(buffer, fileStream, fileInfo, mainWindow);
          receivedBytes += buffer.length;
          buffer = Buffer.alloc(0);
        }
      });

      socket.on('end', () => {
        if (fileStream) {
          fileStream.end();
        }
        onSuccess({
          success: true,
          bytesReceived: receivedBytes,
          duration: Date.now() - this.startTime,
        });
      });

      socket.on('error', onError);
    } catch (error) {
      onError(error);
    }
  }

  processChunk(buffer, fileStream, fileInfo, mainWindow) {
    const delimiterIndex = buffer.indexOf(':');
    if (delimiterIndex === -1) return;

    fileStream.write(buffer.slice(delimiterIndex + 1));

    const receivedBytes = Math.min(Buffer.byteLength(buffer), fileInfo.fileSize);
    const progress =
      fileInfo.fileSize > 0 ? (receivedBytes / fileInfo.fileSize) * 100 : 0;

    if (mainWindow) {
      mainWindow.webContents.send('transfer-progress', {
        percent: Math.min(progress, 99),
        receivedMB: (receivedBytes / 1024 / 1024).toFixed(2),
        totalMB: (fileInfo.fileSize / 1024 / 1024).toFixed(2),
      });
    }
  }
}

module.exports = new NetworkManager();
