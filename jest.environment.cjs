const JSDOMEnvironment = require('jest-environment-jsdom').default;

class CustomJSDOMEnvironment extends JSDOMEnvironment {
  constructor(config, context) {
    super(config, context);

    const baseUrl =
      this.global.location?.origin && this.global.location.origin !== 'null'
        ? this.global.location.origin
        : 'http://localhost';

    this.global.fetch = (input, init) => {
      if (typeof input === 'string' && input.startsWith('/')) {
        return fetch(new URL(input, baseUrl).toString(), init);
      }
      return fetch(input, init);
    };

    this.global.AbortController = AbortController;
    this.global.AbortSignal = AbortSignal;
    this.global.Headers = Headers;
    this.global.Request = Request;
    this.global.Response = Response;
    this.global.TextEncoder = TextEncoder;
    this.global.TextDecoder = TextDecoder;
    this.global.ReadableStream = ReadableStream;
    this.global.TransformStream = TransformStream;
    this.global.WritableStream = WritableStream;
    this.global.BroadcastChannel = BroadcastChannel;
    this.global.structuredClone = structuredClone;
  }
}

module.exports = CustomJSDOMEnvironment;
