/**
 * module-pages barrel — re-exports the shared building blocks for the (app)
 * workspace. The route pages themselves are consumed by Next.js via the file
 * system; these exports let siblings/tests reference the shared pieces.
 */
export { AppNav } from './_components/AppNav';
export { ModulePage } from './_components/ModulePage';
export { ModuleIcon, SparkleIcon } from './_components/icons';
export { APP_MODULES, type AppModule, type ModuleKey } from './_components/modules';
