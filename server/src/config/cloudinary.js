const cloudinary = require('cloudinary').v2;
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const env = require('./env');

const isConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

const uploadsRoot = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsRoot)) {
  fs.mkdirSync(uploadsRoot, { recursive: true });
}

/**
 * Uploads an image buffer to Cloudinary when configured, or falls back to local disk
 * storage in development so the entire upload flow works out of the box.
 */
async function uploadImage(file, subfolder = 'properties') {
  if (!file) return null;

  if (isConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.cloudinary.folder}/${subfolder}`,
          resource_type: 'image',
          transformation: [{ quality: 'auto:good', fetch_format: 'auto', width: 1600, crop: 'limit' }],
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            provider: 'cloudinary',
          });
        }
      );
      stream.end(file.buffer);
    });
  }

  // Local dev fallback
  const dir = path.join(uploadsRoot, subfolder);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const ext = path.extname(file.originalname || '.jpg').toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
  const fullPath = path.join(dir, filename);
  await fs.promises.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${subfolder}/${filename}`,
    publicId: `local:${subfolder}/${filename}`,
    provider: 'local',
  };
}

async function deleteImage(publicId) {
  if (!publicId) return;
  if (publicId.startsWith('local:')) {
    const rel = publicId.replace('local:', '');
    const fullPath = path.join(uploadsRoot, rel);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath).catch(() => {});
    }
    return;
  }
  if (isConfigured) {
    await cloudinary.uploader.destroy(publicId).catch(() => {});
  }
}

module.exports = { uploadImage, deleteImage, isConfigured, uploadsRoot };
