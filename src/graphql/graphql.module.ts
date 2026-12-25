import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { httpConfig } from '../config/http.config.js';
import { EventsModule } from '../events/events.module.js';
import { EventsResolver } from './events.resolver.js';

@Module({
  imports: [
    EventsModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [httpConfig.KEY],
      // `null` when openapi.json is exported: nothing is created there
      useFactory: (http: ConfigType<typeof httpConfig> | null) => ({
        // code first: the schema is made from the decorators. On the computer
        // of a developer it is also written into a file, and the file is in git
        autoSchemaFile: http?.docs ? 'schema.gql' : true,
        sortSchema: true,
        introspection: http?.docs, // «tell me your schema»
        includeStacktraceInErrorResponses: false,
      }),
    }),
  ],
  providers: [EventsResolver],
})
export class GqlModule {}
