const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('ddsDesktop', {
  platform: 'windows',
  appName: 'DDS Expo CRM',
});
