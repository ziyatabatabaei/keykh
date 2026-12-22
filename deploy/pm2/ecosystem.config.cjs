module.exports = {
  apps: [
    {
      name: 'keykhalie-web',
      cwd: '/var/www/keykhalie-web',
      script: 'node_modules/.bin/next',
      args: 'start -p 3000 -H 127.0.0.1',
      instances: 'max',
      exec_mode: 'cluster',
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      merge_logs: true,
      time: true,
    },
  ],
};
