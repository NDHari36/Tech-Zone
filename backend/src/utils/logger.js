const write = (level, event) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    ...event,
  };
  const output = level === "error" ? console.error : console.log;
  output(JSON.stringify(entry));
};

module.exports = {
  info: (event) => write("info", event),
  error: (event) => write("error", event),
};
