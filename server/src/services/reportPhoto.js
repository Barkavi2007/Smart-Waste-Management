const cloudinary = require('cloudinary').v2;

function cloudinaryConfiguration() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error('Photo uploads are not configured on the server. Please contact support.');
    error.statusCode = 503;
    throw error;
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

function uploadReportPhoto(buffer) {
  let client;
  try {
    client = cloudinaryConfiguration();
  } catch (error) {
    return Promise.reject(error);
  }
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream({
      resource_type: 'image',
      folder: 'smart-waste-reports',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    }, (error, result) => {
      if (error) {
        console.error(`Cloudinary report photo upload failed: ${error.message}`);
        const uploadError = new Error('Photo upload failed. Please try again.');
        uploadError.statusCode = 502;
        reject(uploadError);
        return;
      }
      if (!result?.secure_url || !result?.public_id) {
        reject(new Error('Photo upload did not return a secure image URL.'));
        return;
      }
      resolve({ secureUrl: result.secure_url, publicId: result.public_id });
    });
    stream.end(buffer);
  });
}

function deleteReportPhoto(publicId) {
  let client;
  try {
    client = cloudinaryConfiguration();
  } catch (error) {
    return Promise.reject(error);
  }
  return new Promise((resolve, reject) => {
    client.uploader.destroy(publicId, { resource_type: 'image' }, (error) => {
      if (error) {
        console.error(`Cloudinary report photo cleanup failed: ${error.message}`);
        reject(new Error('Photo cleanup failed.'));
        return;
      }
      resolve();
    });
  });
}

module.exports = { uploadReportPhoto, deleteReportPhoto };
