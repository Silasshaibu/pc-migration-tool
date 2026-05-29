const regedit = require('regedit');
const fs = require('fs-extra');

class RegistryManager {
  static async exportRegistry(appNames, outputPath) {
    try {
      let regFileContent = 'Windows Registry Editor Version 5.00\n\n';

      for (const appName of appNames) {
        const registryKeys = await this.findRegistryKeysForApp(appName);

        for (const key of registryKeys) {
          regFileContent += `[${key}]\n`;
          regFileContent += `"DisplayName"="${appName}"\n`;
          regFileContent += `"ExportedDate"="${new Date().toISOString()}"\n`;
          regFileContent += '\n';
        }
      }

      await fs.writeFile(outputPath, regFileContent);

      return {
        success: true,
        path: outputPath,
        appsExported: appNames.length,
      };
    } catch (error) {
      throw error;
    }
  }

  static async findRegistryKeysForApp(appName) {
    return new Promise((resolve) => {
      const keys = [];
      const searchPath =
        'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall';

      regedit.list([searchPath], (err, result) => {
        if (!err && result[searchPath] && result[searchPath].keys) {
          result[searchPath].keys.forEach((key) => {
            const values = result[searchPath].values[key] || {};
            const displayName =
              values.DisplayName && values.DisplayName.value;
            if (
              displayName &&
              displayName.toLowerCase().includes(appName.toLowerCase())
            ) {
              keys.push(`${searchPath}\\${key}`);
            }
          });
        }
        resolve(keys);
      });
    });
  }

  static async importRegistry(regFilePath) {
    return new Promise((resolve, reject) => {
      try {
        const { execSync } = require('child_process');
        execSync(`regedit /s "${regFilePath}"`, {
          stdio: 'pipe',
          shell: true,
        });
        resolve({ success: true, path: regFilePath });
      } catch (error) {
        reject(error);
      }
    });
  }
}

module.exports = RegistryManager;
