import { Command, Option } from '@commander-js/extra-typings';
import type {
  CreateTemplateRequest,
  CreateTemplateVersionRequest,
  RenderTemplateRequest,
  UpdateTemplateRequest,
} from '@nuntly/sdk';
import { confirmAction, createNuntlyClient } from '../auth.js';
import { resolveBody } from '../files.js';
import { parseFormat, printError, printResult } from '../output.js';
import { withSpinner } from '../spinner.js';
import { nullable } from '../values.js';

export const templatesCommand = new Command('templates').description('Templates resource.');

const versionsSub = new Command('versions');
templatesCommand.addCommand(versionsSub);

versionsSub
  .command('create')
  .description(
    'Creates a draft version of a template from a subject, HTML, optional text and variables. Unchanged content returns the latest version instead.',
  )
  .argument('<template-id>', 'The templateId')
  .option('--subject <value>', 'subject (required)')
  .option('--html <value>', 'html (required)')
  .option('--text <value>', 'The plain-text body.')
  .option('--variables <value>', 'Variables the content may reference, at most 20. Immutable once created.')
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    "\nExample:\n  $ nuntly templates versions create tpl_01kabn43yqyxn2bx4ve84mczd3 --subject \"Verify your email address\" --html '<h1>Welcome</h1><p>Thank you for signing up! Please verify your email address.</p>' --text 'Thank you for signing up! Please verify your email address.'\n  $ cat payload.json | nuntly templates versions create tpl_01kabn43yqyxn2bx4ve84mczd3 --file -\n  $ nuntly templates versions create tpl_01kabn43yqyxn2bx4ve84mczd3 --file payload.json",
  )
  .action(async (templateId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        variables: opts.variables != null ? JSON.parse(opts.variables as string) : undefined,
      });
      const result = await withSpinner('Creating...', () =>
        nuntly.templates.versions.create(templateId, body as CreateTemplateVersionRequest),
      );
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

versionsSub
  .command('list')
  .description(
    'Lists the versions of a template, newest first, to compare drafts with the published version and see when each one was published.',
  )
  .argument('<template-id>', 'The templateId')
  .option('--cursor <cursor>', 'Pagination cursor')
  .option('--limit <limit>', 'The maximum number of results to return, from 1 to 30. Defaults to 30.')
  .option('--all', 'Fetch all pages (auto-paginate)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    "\nExample:\n  $ nuntly templates versions list tpl_01kabn43yqyxn2bx4ve84mczd3\n  $ nuntly templates versions list tpl_01kabn43yqyxn2bx4ve84mczd3 --format json | jq '.data[].id'",
  )
  .action(async (templateId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      if (opts.all) {
        const page = await withSpinner('Loading...', () =>
          nuntly.templates.versions.list(templateId, {
            cursor: opts.cursor,
            limit: opts.limit ? Number(opts.limit) : undefined,
          }),
        );
        const all = [] as typeof page.data;
        for await (const item of page) all.push(item);
        printResult({ data: all, nextCursor: null }, opts);
      } else {
        const page = await withSpinner('Loading...', () =>
          nuntly.templates.versions.list(templateId, {
            cursor: opts.cursor,
            limit: opts.limit ? Number(opts.limit) : undefined,
          }),
        );
        printResult({ data: page.data, nextCursor: page.nextCursor }, opts);
      }
    } catch (error) {
      printError(error, opts);
    }
  });

versionsSub
  .command('publish')
  .description(
    'Publishes a draft version so new broadcasts and new sends of the template use it. Its content is checked first, and a version that fails is refused.',
  )
  .argument('<template-id>', 'The templateId')
  .argument('<version-id>', 'The versionId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly templates versions publish tpl_01kabn43yqyxn2bx4ve84mczd3 tpv_01kabn43yqyxn2bx4ve84mczd3',
  )
  .action(async (templateId, versionId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Updating...', () => nuntly.templates.versions.publish(templateId, versionId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

versionsSub
  .command('retrieve')
  .description(
    'Retrieves a template version with its subject, its status, its variables and the date it was published. Download its HTML and text separately.',
  )
  .argument('<template-id>', 'The templateId')
  .argument('<version-id>', 'The versionId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly templates versions retrieve tpl_01kabn43yqyxn2bx4ve84mczd3 tpv_01kabn43yqyxn2bx4ve84mczd3',
  )
  .action(async (templateId, versionId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.templates.versions.retrieve(templateId, versionId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

const versionsContentSub = new Command('content');
versionsSub.addCommand(versionsContentSub);

versionsContentSub
  .command('retrieve')
  .description(
    'Gives temporary links to download the HTML and text content of a template version, with the time each link expires or why it is missing.',
  )
  .argument('<template-id>', 'The templateId')
  .argument('<version-id>', 'The versionId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly templates versions content retrieve tpl_01kabn43yqyxn2bx4ve84mczd3 tpv_01kabn43yqyxn2bx4ve84mczd3',
  )
  .action(async (templateId, versionId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () =>
        nuntly.templates.versions.content.retrieve(templateId, versionId),
      );
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

templatesCommand
  .command('create')
  .description(
    'Creates a template for a broadcast or a transactional email, with a name and an optional alias. Write its content as versions, then publish one.',
  )
  .option('--name <value>', 'A name for the template, shown only to your team. (required)')
  .addOption(
    new Option('--type <value>', 'What the template is sent as.').choices(['transactional', 'broadcast'] as const),
  )
  .option('--alias <value>', 'A unique name within the organization, usable in place of the template id.')
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly templates create --name "Welcome email"\n  $ cat payload.json | nuntly templates create --file -\n  $ nuntly templates create --file payload.json',
  )
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        name: opts.name,
        type: opts.type,
        alias: opts.alias,
      });
      const result = await withSpinner('Creating...', () => nuntly.templates.create(body as CreateTemplateRequest));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

templatesCommand
  .command('delete')
  .description(
    'Deletes a template and all its versions. Refused once any broadcast, sent ones included, uses the template or one of its versions.',
  )
  .argument('<template-id>', 'The templateId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly templates delete tpl_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (templateId, opts, cmd) => {
    try {
      const { nuntly, globals } = createNuntlyClient(cmd);
      if (!(await confirmAction('delete', 'template', templateId, !!globals.yes))) return;
      const result = await withSpinner('Deleting...', () => nuntly.templates.delete(templateId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

templatesCommand
  .command('list')
  .description(
    'Lists the templates of your organization, newest first, with their name, type, alias and whether a version has been published yet.',
  )
  .option('--cursor <cursor>', 'Pagination cursor')
  .option('--limit <limit>', 'The maximum number of results to return, from 1 to 30. Defaults to 30.')
  .option('--all', 'Fetch all pages (auto-paginate)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    "\nExample:\n  $ nuntly templates list\n  $ nuntly templates list --format json | jq '.data[].id'",
  )
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      if (opts.all) {
        const page = await withSpinner('Loading...', () =>
          nuntly.templates.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        const all = [] as typeof page.data;
        for await (const item of page) all.push(item);
        printResult({ data: all, nextCursor: null }, opts);
      } else {
        const page = await withSpinner('Loading...', () =>
          nuntly.templates.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        printResult({ data: page.data, nextCursor: page.nextCursor }, opts);
      }
    } catch (error) {
      printError(error, opts);
    }
  });

templatesCommand
  .command('render')
  .description(
    'Renders content for a template with sample values, without storing it, and lists every refusal a version with that content would get. Use made-up sample values.',
  )
  .argument('<template-id>', 'The templateId')
  .option('--subject <value>', 'subject (required)')
  .option('--html <value>', 'html (required)')
  .option('--text <value>', 'The plain-text body.')
  .option(
    '--variables <value>',
    'Variables the content may reference. More than 20 are listed as refusals; more than 100 make the request malformed.',
  )
  .option('--sample <value>', 'Made-up values to render the content with. Never stored.')
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    "\nExample:\n  $ nuntly templates render tpl_01kabn43yqyxn2bx4ve84mczd3 --subject \"Verify your email address\" --html '<h1>Welcome</h1><p>Thank you for signing up! Please verify your email address.</p>' --text 'Thank you for signing up! Please verify your email address.'\n  $ cat payload.json | nuntly templates render tpl_01kabn43yqyxn2bx4ve84mczd3 --file -\n  $ nuntly templates render tpl_01kabn43yqyxn2bx4ve84mczd3 --file payload.json",
  )
  .action(async (templateId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        variables: opts.variables != null ? JSON.parse(opts.variables as string) : undefined,
        sample: opts.sample != null ? JSON.parse(opts.sample as string) : undefined,
      });
      const result = await withSpinner('Loading...', () =>
        nuntly.templates.render(templateId, body as RenderTemplateRequest),
      );
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

templatesCommand
  .command('retrieve')
  .description(
    'Retrieves a template with its name, its type, broadcast or transactional, its optional alias, and whether a version has been published yet.',
  )
  .argument('<template-id>', 'The templateId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly templates retrieve tpl_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (templateId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.templates.retrieve(templateId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

templatesCommand
  .command('update')
  .description(
    'Renames a template, or sets, changes or removes the alias you use to send it. An alias already used by another template is refused.',
  )
  .argument('<template-id>', 'The templateId')
  .option('--name <value>', 'A name for the template, shown only to your team.')
  .option('--alias <value>', 'Set to null to remove the alias.')
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly templates update tpl_01kabn43yqyxn2bx4ve84mczd3 --name "Welcome email"\n  $ cat payload.json | nuntly templates update tpl_01kabn43yqyxn2bx4ve84mczd3 --file -\n  $ nuntly templates update tpl_01kabn43yqyxn2bx4ve84mczd3 --file payload.json',
  )
  .action(async (templateId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        name: opts.name,
        alias: nullable(opts.alias),
      });
      const result = await withSpinner('Updating...', () =>
        nuntly.templates.update(templateId, body as UpdateTemplateRequest),
      );
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });
