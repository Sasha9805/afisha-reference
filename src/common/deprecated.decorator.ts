import { applyDecorators, Header } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';

interface Deprecation {
  since: string; // dates: 2026-12-25
  sunset: string; // may be switched off after this day
  use: string; // the new address
}

// A machine reads the headers, a developer reads the document.
// The route works as before
export function Deprecated({ since, sunset, use }: Deprecation) {
  const seconds = new Date(since).getTime() / 1000;
  return applyDecorators(
    ApiOperation({
      deprecated: true,
      description: `Use ${use}. Works until ${sunset}`,
    }),
    Header('Deprecation', `@${seconds}`), // RFC 9745
    Header('Sunset', new Date(sunset).toUTCString()), // RFC 8594
    Header('Link', `<${use}>; rel="successor-version"`),
  );
}
