function emitInventoryUpdated(io) {
  io?.emit("inventory_updated");
}

function emitCartUpdated(io, userId) {
  if (!io || !userId) return;
  io.to(`user_${userId}`).emit("cart_updated");
}

module.exports = { emitInventoryUpdated, emitCartUpdated };
