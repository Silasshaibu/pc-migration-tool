const { execSync } = require('child_process');
const fs = require('fs-extra');
const path = require('path');

class InstallationManager {
  static async installApps(appPaths, registryFile, mainWindow) {
    try {
      const results = {
        success: true,
        installed: [],
        failed: [],
        registryImported: false,
      };

      if (registryFile && fs.existsSync(registryFile)) {
        try {
          execSync(`regedit /s "${registryFile}"`, { stdio: 'pipe' });
          results.registryImported = true;
        } catch (err) {
          console.warn('Registry import warning:', err.message);
        }
      }

      const programFiles = process.env.ProgramFiles;

      for (const appPath of appPaths) {
        try {
          const appName = path.basename(appPath);
          const destPath = path.join(programFiles, appName);

          await fs.copy(appPath, destPath);
          await this.runPostInstallScript(destPath);

          results.installed.push(appName);

          if (mainWindow) {
            mainWindow.webContents.send('installation-progress', {
              installed: results.installed.length,
              total: appPaths.length,
              currentApp: appName,
            });
          }
        } catch (err) {
          results.failed.push({
            app: path.basename(appPath),
            error: err.message,
          });
        }
      }

      return results;
    } catch (error) {
      throw error;
    }
  }

  static async runPostInstallScript(appPath) {
    const scripts = ['setup.bat', 'install.bat', 'post_install.bat'];

    for (const script of scripts) {
      const scriptPath = path.join(appPath, script);
      if (fs.existsSync(scriptPath)) {
        try {
          execSync(`"${scriptPath}"`, { stdio: 'pipe', cwd: appPath });
          return;
        } catch (err) {
          console.warn(`Script ${script} failed:`, err.message);
        }
      }
    }
  }
}

module.exports = InstallationManager;
