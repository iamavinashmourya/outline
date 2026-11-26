module.exports = {
  apps: [
    {
      name: "outline",
      script: "bootstrap.mjs",
      cwd: "/opt/outline",
      instances: 1, // Single instance to prevent SQLite multi-process write contention
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1500M",
      env_production: {
        NODE_ENV: "production",
        HOST: "127.0.0.1",
        PORT: 4174,
        TRUST_PROXY: "true",
        SECURE_COOKIES: "true",
        ALLOW_DEMO_AUTH: "false"
      },
      kill_timeout: 10000,
      wait_ready: false,
      error_file: "/var/log/outline/error.log",
      out_file: "/var/log/outline/out.log",
      merge_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss Z"
    }
  ]
};
