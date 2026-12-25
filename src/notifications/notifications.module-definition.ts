import { ConfigurableModuleBuilder } from '@nestjs/common';
import type { NotificationsOptions } from './notifications.options.js';

// makes the parent class with forRoot() and forRootAsync()
export const {
  ConfigurableModuleClass,
  MODULE_OPTIONS_TOKEN: NOTIFICATIONS_OPTIONS,
} = new ConfigurableModuleBuilder<NotificationsOptions>({
  moduleName: 'Notifications', // for error messages
})
  .setClassMethodName('forRoot') // the default name is `register`
  .setExtras({ isGlobal: false }, (definition, { isGlobal }) => ({
    ...definition,
    global: isGlobal,
  }))
  .build();
