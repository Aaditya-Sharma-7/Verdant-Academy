const ApiError = require("../../utils/apiError");
const { VIDEO_PROVIDER } = require("../../config/constants.config");

/**
 * Check if hostname is an internal, local, or private network address
 */
function isPrivateOrLocalHost(hostname) {
  if (!hostname) return true;
  const lower = hostname.toLowerCase();

  // Loopback and internal local domains
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".lan") ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower === "[::1]"
  ) {
    return true;
  }

  // IPv4 octet check for private and loopback ranges
  const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const match = lower.match(ipv4Regex);
  if (match) {
    const octets = match.slice(1, 5).map(Number);
    if (octets.some((o) => o < 0 || o > 255)) return true;

    // 127.0.0.0/8 (Loopback)
    if (octets[0] === 127) return true;
    // 10.0.0.0/8 (RFC 1918 Private)
    if (octets[0] === 10) return true;
    // 172.16.0.0/12 (RFC 1918 Private: 172.16 - 172.31)
    if (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) return true;
    // 192.168.0.0/16 (RFC 1918 Private)
    if (octets[0] === 192 && octets[1] === 168) return true;
    // 169.254.0.0/16 (Link-local / Cloud metadata)
    if (octets[0] === 169 && octets[1] === 254) return true;
    // 0.0.0.0/8
    if (octets[0] === 0) return true;
  }

  return false;
}

function isYouTubeHost(hostname) {
  const h = hostname.toLowerCase();
  return (
    h === "youtube.com" ||
    h === "www.youtube.com" ||
    h === "m.youtube.com" ||
    h === "youtu.be" ||
    h === "www.youtu.be" ||
    h.endsWith(".youtube.com") ||
    h.endsWith(".youtu.be")
  );
}

function isVimeoHost(hostname) {
  const h = hostname.toLowerCase();
  return (
    h === "vimeo.com" ||
    h === "www.vimeo.com" ||
    h === "player.vimeo.com" ||
    h.endsWith(".vimeo.com")
  );
}

function isCloudinaryHost(hostname) {
  const h = hostname.toLowerCase();
  return (
    h === "cloudinary.com" ||
    h === "res.cloudinary.com" ||
    h.endsWith(".cloudinary.com")
  );
}

/**
 * Validate external video reference payload with strict provider and hostname rules
 */
function validateVideoReference(data) {
  const { videoUrl, duration, provider } = data;

  if (!videoUrl || typeof videoUrl !== "string" || !videoUrl.trim()) {
    throw ApiError.badRequest("videoUrl is required");
  }

  const trimmedUrl = videoUrl.trim();

  // Validate URL structure and protocol
  let parsed;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    throw ApiError.badRequest("Invalid video URL format");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw ApiError.badRequest(
      "Only HTTP and HTTPS protocols are permitted for video references"
    );
  }

  // Reject local, loopback, link-local, and private addresses
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw ApiError.badRequest(
      "Internal, loopback, and private network video URLs are not allowed"
    );
  }

  let finalProvider = null;

  if (provider && String(provider).toLowerCase().trim() !== VIDEO_PROVIDER.NONE) {
    const requested = String(provider).toLowerCase().trim();
    if (!Object.values(VIDEO_PROVIDER).includes(requested)) {
      throw ApiError.badRequest(`Invalid video provider "${provider}"`);
    }

    if (requested === VIDEO_PROVIDER.YOUTUBE) {
      if (!isYouTubeHost(parsed.hostname)) {
        throw ApiError.badRequest(
          `URL hostname "${parsed.hostname}" does not match YouTube provider`
        );
      }
      finalProvider = VIDEO_PROVIDER.YOUTUBE;
    } else if (requested === VIDEO_PROVIDER.VIMEO) {
      if (!isVimeoHost(parsed.hostname)) {
        throw ApiError.badRequest(
          `URL hostname "${parsed.hostname}" does not match Vimeo provider`
        );
      }
      finalProvider = VIDEO_PROVIDER.VIMEO;
    } else if (requested === VIDEO_PROVIDER.CLOUDINARY) {
      if (!isCloudinaryHost(parsed.hostname)) {
        throw ApiError.badRequest(
          `URL hostname "${parsed.hostname}" does not match Cloudinary provider`
        );
      }
      finalProvider = VIDEO_PROVIDER.CLOUDINARY;
    } else if (requested === VIDEO_PROVIDER.CUSTOM) {
      finalProvider = VIDEO_PROVIDER.CUSTOM;
    } else {
      finalProvider = VIDEO_PROVIDER.NONE;
    }
  } else {
    // Auto-detect provider based on strict hostname matching
    if (isYouTubeHost(parsed.hostname)) {
      finalProvider = VIDEO_PROVIDER.YOUTUBE;
    } else if (isVimeoHost(parsed.hostname)) {
      finalProvider = VIDEO_PROVIDER.VIMEO;
    } else if (isCloudinaryHost(parsed.hostname)) {
      finalProvider = VIDEO_PROVIDER.CLOUDINARY;
    } else {
      finalProvider = VIDEO_PROVIDER.CUSTOM;
    }
  }

  let parsedDuration = 0;
  if (duration !== undefined && duration !== null) {
    parsedDuration = Number(duration);
    if (isNaN(parsedDuration) || parsedDuration < 0) {
      throw ApiError.badRequest("Duration must be a positive number");
    }
  }

  return {
    videoUrl: trimmedUrl,
    provider: finalProvider,
    duration: parsedDuration,
  };
}

module.exports = {
  validateVideoReference,
  isPrivateOrLocalHost,
  isYouTubeHost,
  isVimeoHost,
  isCloudinaryHost,
};
