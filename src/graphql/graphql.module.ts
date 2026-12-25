import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { httpConfig } from '../config/http.config.js';
import { EventsModule } from '../events/events.module.js';
import { RegistrationsModule } from '../registrations/registrations.module.js';
import { RegistrationsService } from '../registrations/registrations.service.js';
import { EventsResolver } from './events.resolver.js';
import { createContext, type GraphQLContext } from './graphql-context.js';
import { maxRootFields } from './max-root-fields.js';
import { RegistrationsResolver } from './registrations.resolver.js';

@Module({
  imports: [
    EventsModule,
    RegistrationsModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [RegistrationsModule],
      inject: [httpConfig.KEY, RegistrationsService],
      // `null` when openapi.json is exported: nothing is created there
      useFactory: (
        http: ConfigType<typeof httpConfig> | null,
        registrations: RegistrationsService,
      ) => ({
        // code first: the schema is made from the decorators. On the computer
        // of a developer it is also written into a file, and the file is in git
        autoSchemaFile: http?.docs ? 'schema.gql' : true,
        sortSchema: true,
        introspection: http?.docs, // «tell me your schema»
        context: (http: Pick<GraphQLContext, 'req' | 'res'>) =>
          createContext(http, registrations),
        validationRules: [maxRootFields(10)],
        // by default Apollo closes the port at once, before the other hooks
        stopOnApplicationShutdown: true,
        includeStacktraceInErrorResponses: false,
        // without this an error thrown inside a field resolver (@ResolveField)
        // skips our exception filter, and the raw text of a database error
        // goes to the client. Only filters: with 'guards' every global guard
        // would run once per field of every row
        fieldResolverEnhancers: ['filters'],
      }),
    }),
  ],
  providers: [EventsResolver, RegistrationsResolver],
})
export class GqlModule {}
