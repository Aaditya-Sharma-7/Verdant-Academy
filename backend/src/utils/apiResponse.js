/**
 * Standardized API Response Envelope
 */
class ApiResponse {
  constructor(statusCode, message = "Success", data = null, meta = null) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    if (data !== null && data !== undefined) {
      this.data = data;
    }
    if (meta !== null && meta !== undefined) {
      this.meta = meta;
    }
  }

  send(res) {
    const payload = {
      success: this.success,
      message: this.message,
    };

    if (this.data !== undefined) {
      payload.data = this.data;
    }

    if (this.meta !== undefined) {
      payload.meta = this.meta;
    }

    return res.status(this.statusCode).json(payload);
  }

  static success(res, statusCode, message, data, meta) {
    return new ApiResponse(statusCode, message, data, meta).send(res);
  }

  static created(res, message, data, meta) {
    return new ApiResponse(201, message, data, meta).send(res);
  }
}

module.exports = ApiResponse;

