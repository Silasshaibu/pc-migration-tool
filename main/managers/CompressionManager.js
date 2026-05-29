const archiver = require('archiver');
const decompress = require('decompress');
const fs = require('fs-extra');
const path = require('path');

class CompressionManager {
  static async compressApps(appPaths, outputPath, mainWindow) {
    return new Promise((resolve, reject) => {
      try {
        const archive = archiver('zip', { zlib: { level: 9 } });
        const output = fs.createWriteStream(outputPath);
        let totalSize = 0;
        let processedSize = 0;

        appPaths.forEach((appPath) => {
          if (fs.existsSync(appPath)) {
            totalSize += this.getDirectorySize(appPath);
          }
        });

        output.on('close', () => {
          resolve({
            success: true,
            outputSize: archive.pointer(),
            outputPath: outputPath,
            compressed: totalSize > 0 ? totalSize - archive.pointer() : 0,
          });
        });

        archive.on('error', (err) => reject(err));

        archive.on('data', (data) => {
          processedSize += data.length;
          const progress = totalSize > 0 ? (processedSize / totalSize) * 100 : 0;

          if (mainWindow) {
            mainWindow.webContents.send('compression-progress', {
              percent: Math.min(progress, 99),
              processed: processedSize,
              total: totalSize,
            });
          }
        });

        archive.pipe(output);

        appPaths.forEach((appPath) => {
          if (fs.existsSync(appPath)) {
            const appName = path.basename(appPath);
            archive.directory(appPath, appName);
          }
        });

        archive.finalize();
      } catch (error) {
        reject(error);
      }
    });
  }

  static async decompressApps(zipPath, outputPath) {
    try {
      await fs.ensureDir(outputPath);
      const files = await decompress(zipPath, outputPath);

      return {
        success: true,
        extractedFiles: files.length,
        outputPath: outputPath,
      };
    } catch (error) {
      throw error;
    }
  }

  static getDirectorySize(dirPath) {
    let size = 0;

    try {
      const files = fs.readdirSync(dirPath, { recursive: true });

      files.forEach((file) => {
        const filePath = path.join(dirPath, file);
        try {
          const stat = fs.statSync(filePath);
          if (stat.isFile()) {
            size += stat.size;
          }
        } catch (err) {
          // skip inaccessible files
        }
      });
    } catch (err) {
      console.error(`Error calculating size for ${dirPath}:`, err);
    }

    return size;
  }
}

module.exports = CompressionManager;
