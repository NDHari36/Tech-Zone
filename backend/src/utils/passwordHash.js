const bcrypt = require("bcrypt");

async function hashPassword(password, rounds = 10) {
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("Password must not be empty");
  }
  return bcrypt.hash(password, rounds);
}

async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

if (require.main === module) {
  const password = process.argv[2] || "123456";
  hashPassword(password)
    .then((hash) => console.log(hash))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}

module.exports = { hashPassword, comparePassword };
