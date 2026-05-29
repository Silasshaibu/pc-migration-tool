const regedit = require('regedit');
const fs = require('fs');
const path = require('path');

class DiscoveryManager {
  static async scanInstalledApps() {
    try {
      const apps64 = await this.getAppsFromRegistry(
        'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
      );

      const apps32 = await this.getAppsFromRegistry(
        'HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
      );

      const allApps = [...apps64, ...apps32];
      const deduped = Array.from(
        new Map(allApps.map((app) => [app.name, app])).values()
      );

      return deduped
        .filter((app) => !this.isSystemApp(app.name) && app.name.length > 2)
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
      console.error('Discovery error:', error);
      throw error;
    }
  }

  static async getAppsFromRegistry(regPath) {
    return new Promise((resolve, reject) => {
      regedit.list([regPath], (err, result) => {
        if (err) {
          resolve([]);
          return;
        }

        const apps = [];
        const registryData = result[regPath];

        if (registryData && registryData.keys) {
          registryData.keys.forEach((key) => {
            const values = registryData.values[key] || {};
            const appName =
              (values.DisplayName && values.DisplayName.value) || key;
            const installPath =
              (values.InstallLocation && values.InstallLocation.value) || '';

            if (appName && appName.length > 1) {
              apps.push({
                name: appName,
                installPath: installPath,
                version:
                  (values.DisplayVersion && values.DisplayVersion.value) ||
                  'Unknown',
                publisher:
                  (values.Publisher && values.Publisher.value) || 'Unknown',
                uninstallString:
                  (values.UninstallString && values.UninstallString.value) ||
                  '',
                registryKey: key,
              });
            }
          });
        }

        resolve(apps);
      });
    });
  }

  static isSystemApp(name) {
    const systemKeywords = [
      'Windows',
      'Microsoft',
      'Intel',
      '.NET',
      'Runtime',
      'Redistributable',
      'Update',
      'Security',
      'Driver',
    ];

    return systemKeywords.some((keyword) =>
      name.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  static getAppSize(appPath) {
    try {
      if (!fs.existsSync(appPath)) return 0;

      let size = 0;
      const files = fs.readdirSync(appPath, { recursive: true });

      files.forEach((file) => {
        const filePath = path.join(appPath, file);
        try {
          if (fs.statSync(filePath).isFile()) {
            size += fs.statSync(filePath).size;
          }
        } catch (err) {
          // skip inaccessible files
        }
      });

      return size;
    } catch (error) {
      return 0;
    }
  }
}

module.exports = DiscoveryManager;
