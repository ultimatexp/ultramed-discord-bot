const sharp = require('sharp');

/**
 * Converts an image buffer to AVIF format for compact storage
 * @param {Buffer} buffer - Original image buffer
 * @returns {Promise<Buffer>} Compact AVIF image buffer
 */
async function toAvif(buffer) {
  try {
    return await sharp(buffer)
      .avif({ quality: 50 }) // Good balance between quality and size
      .toBuffer();
  } catch (error) {
    console.error('Error converting image to AVIF:', error);
    throw error;
  }
}

module.exports = { toAvif };
