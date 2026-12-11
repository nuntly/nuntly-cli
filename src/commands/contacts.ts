import { Command, Option } from '@commander-js/extra-typings';
import type {
  CreateContactImportRequest,
  CreateContactRequest,
  SetContactTopicMembershipRequest,
  UpdateContactRequest,
} from '@nuntly/sdk';
import { confirmAction, createNuntlyClient } from '../auth.js';
import { resolveBody } from '../files.js';
import { parseFormat, printError, printResult } from '../output.js';
import { withSpinner } from '../spinner.js';

export const contactsCommand = new Command('contacts').description('Contacts resource.');

const segmentsSub = new Command('segments');
contactsCommand.addCommand(segmentsSub);

segmentsSub
  .command('add')
  .description(
    'Adds a contact to a segment so the broadcasts sent to that segment reach it. Adding a contact that is already a member changes nothing.',
  )
  .argument('<contact-id>', 'The contactId')
  .argument('<segment-id>', 'The segmentId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly contacts segments add ct_01kabn43yqyxn2bx4ve84mczd3 seg_01kabn43yqyxn2bx4ve84mczd3',
  )
  .action(async (contactId, segmentId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Creating...', () => nuntly.contacts.segments.add(contactId, segmentId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

segmentsSub
  .command('list')
  .description(
    'Lists every segment a contact belongs to, with the date it was added to each one, to see which segment broadcasts can reach the contact.',
  )
  .argument('<contact-id>', 'The contactId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly contacts segments list ct_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (contactId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.contacts.segments.list(contactId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

segmentsSub
  .command('remove')
  .description(
    'Removes a contact from a segment, so the broadcasts sent to that segment no longer reach it. The contact and the segment are both kept.',
  )
  .argument('<contact-id>', 'The contactId')
  .argument('<segment-id>', 'The segmentId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly contacts segments remove ct_01kabn43yqyxn2bx4ve84mczd3 seg_01kabn43yqyxn2bx4ve84mczd3',
  )
  .action(async (contactId, segmentId, opts, cmd) => {
    try {
      const { nuntly, globals } = createNuntlyClient(cmd);
      if (!(await confirmAction('delete', 'contact segment', contactId, !!globals.yes))) return;
      const result = await withSpinner('Deleting...', () => nuntly.contacts.segments.remove(contactId, segmentId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

segmentsSub
  .command('retrieve')
  .description(
    'Checks whether a contact belongs to a segment. Returns the date the contact was added, or a not found error when it is not a member.',
  )
  .argument('<contact-id>', 'The contactId')
  .argument('<segment-id>', 'The segmentId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly contacts segments retrieve ct_01kabn43yqyxn2bx4ve84mczd3 seg_01kabn43yqyxn2bx4ve84mczd3',
  )
  .action(async (contactId, segmentId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.contacts.segments.retrieve(contactId, segmentId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

const importsSub = new Command('imports');
contactsCommand.addCommand(importsSub);

importsSub
  .command('create')
  .description(
    'Starts a contact import from a CSV file and returns where to upload it. Post the upload form fields, then the file of up to 20 MB, before the link expires.',
  )
  .addOption(
    new Option(
      '--on-conflict <value>',
      'What to do with a row whose address matches an existing contact: update it (upsert) or leave it unchanged (skip). Defaults to upsert.',
    ).choices(['upsert', 'skip'] as const),
  )
  .addOption(new Option('--imports-format <value>', 'The file format. Defaults to csv.').choices(['csv'] as const))
  .option(
    '--declared-file-size <value>',
    'The size of the file you will upload, in bytes, at most 20971520. The upload accepts no larger file.',
  )
  .option(
    '--column-mapping <value>',
    'Maps a header of the file to its target. Headers are compared after removing surrounding whitespace, letter case significant. Exactly one header maps to the email. Unmapped columns are ignored.',
  )
  .option('--segments <value>', 'Segments every imported contact is added to, at most 25. Duplicates are collapsed.')
  .option(
    '--topics <value>',
    'Topic states applied to every imported contact, at most 25. Identical entries are collapsed; a topic listed with two states is refused.',
  )
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--idempotency-key <key>', 'Idempotency-Key header (auto-generated when omitted)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly contacts imports create --column-mapping \'{"E-mail":{"type":"email"},"Plan":{"type":"property","name":"plan"}}\'\n  $ cat payload.json | nuntly contacts imports create --file -\n  $ nuntly contacts imports create --file payload.json',
  )
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        onConflict: opts.onConflict,
        format: opts.importsFormat,
        declaredFileSize: opts.declaredFileSize != null ? Number(opts.declaredFileSize) : undefined,
        columnMapping: opts.columnMapping != null ? JSON.parse(opts.columnMapping as string) : undefined,
        segments: opts.segments != null ? JSON.parse(opts.segments as string) : undefined,
        topics: opts.topics != null ? JSON.parse(opts.topics as string) : undefined,
      });
      const result = await withSpinner('Creating...', () =>
        nuntly.contacts.imports.create(
          body as CreateContactImportRequest,
          opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey as string } : undefined,
        ),
      );
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

importsSub
  .command('list')
  .description(
    'Lists your contact imports, most recent first, with the status, the file and how many rows were added, updated, skipped or failed in each.',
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
    "\nExample:\n  $ nuntly contacts imports list\n  $ nuntly contacts imports list --format json | jq '.data[].id'",
  )
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      if (opts.all) {
        const page = await withSpinner('Loading...', () =>
          nuntly.contacts.imports.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        const all = [] as typeof page.data;
        for await (const item of page) all.push(item);
        printResult({ data: all, nextCursor: null }, opts);
      } else {
        const page = await withSpinner('Loading...', () =>
          nuntly.contacts.imports.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        printResult({ data: page.data, nextCursor: page.nextCursor }, opts);
      }
    } catch (error) {
      printError(error, opts);
    }
  });

importsSub
  .command('retrieve')
  .description(
    'Retrieves a contact import to follow its progress: its status, its file, and how many rows were added, updated, skipped or failed.',
  )
  .argument('<import-id>', 'The importId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly contacts imports retrieve ctimp_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (importId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.contacts.imports.retrieve(importId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

const topicsSub = new Command('topics');
contactsCommand.addCommand(topicsSub);

topicsSub
  .command('list')
  .description(
    'Lists every topic of your organization with whether a contact is subscribed to it, so you can show or manage its email preferences.',
  )
  .argument('<contact-id>', 'The contactId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly contacts topics list ct_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (contactId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.contacts.topics.list(contactId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

topicsSub
  .command('update')
  .description(
    'Subscribes a contact to a topic, or unsubscribes it. Broadcasts sent under a topic skip the contacts who unsubscribed from that topic.',
  )
  .argument('<contact-id>', 'The contactId')
  .argument('<topic-id>', 'The topicId')
  .addOption(
    new Option('--state <value>', 'The subscribe/unsubscribe state. (required)').choices([
      'subscribed',
      'unsubscribed',
    ] as const),
  )
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly contacts topics update ct_01kabn43yqyxn2bx4ve84mczd3 tpc_01kabn43yqyxn2bx4ve84mczd3 --state subscribed\n  $ cat payload.json | nuntly contacts topics update ct_01kabn43yqyxn2bx4ve84mczd3 tpc_01kabn43yqyxn2bx4ve84mczd3 --file -\n  $ nuntly contacts topics update ct_01kabn43yqyxn2bx4ve84mczd3 tpc_01kabn43yqyxn2bx4ve84mczd3 --file payload.json',
  )
  .action(async (contactId, topicId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        state: opts.state,
      });
      const result = await withSpinner('Updating...', () =>
        nuntly.contacts.topics.update(contactId, topicId, body as SetContactTopicMembershipRequest),
      );
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

contactsCommand
  .command('create')
  .description(
    'Adds a contact to your audience from an email address, with optional property values to personalize your broadcasts. Each address is unique.',
  )
  .option('--email <value>', 'The contact email address. Stored lowercased and trimmed. (required)')
  .option('--properties <value>', 'Contact properties keyed by name. A null value means not supplied.')
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly contacts create --email jane@example.com\n  $ cat payload.json | nuntly contacts create --file -\n  $ nuntly contacts create --file payload.json',
  )
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        email: opts.email,
        properties: opts.properties != null ? JSON.parse(opts.properties as string) : undefined,
      });
      const result = await withSpinner('Creating...', () => nuntly.contacts.create(body as CreateContactRequest));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

contactsCommand
  .command('delete')
  .description(
    'Removes a contact from your audience for good. Past broadcasts keep its address in their recipient list until your retention window ends.',
  )
  .argument('<contact-id>', 'The contactId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly contacts delete ct_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (contactId, opts, cmd) => {
    try {
      const { nuntly, globals } = createNuntlyClient(cmd);
      if (!(await confirmAction('delete', 'contact', contactId, !!globals.yes))) return;
      const result = await withSpinner('Deleting...', () => nuntly.contacts.delete(contactId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

contactsCommand
  .command('list')
  .description(
    'Lists the contacts of your organization, newest first, with their email address and dates. Retrieve a contact to read its property values.',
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
    "\nExample:\n  $ nuntly contacts list\n  $ nuntly contacts list --format json | jq '.data[].id'",
  )
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      if (opts.all) {
        const page = await withSpinner('Loading...', () =>
          nuntly.contacts.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        const all = [] as typeof page.data;
        for await (const item of page) all.push(item);
        printResult({ data: all, nextCursor: null }, opts);
      } else {
        const page = await withSpinner('Loading...', () =>
          nuntly.contacts.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        printResult({ data: page.data, nextCursor: page.nextCursor }, opts);
      }
    } catch (error) {
      printError(error, opts);
    }
  });

contactsCommand
  .command('retrieve')
  .description(
    'Retrieves a contact with its email address, the dates it was added and last changed, and the property values used to personalize your broadcasts.',
  )
  .argument('<contact-id>', 'The contactId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly contacts retrieve ct_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (contactId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.contacts.retrieve(contactId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

contactsCommand
  .command('update')
  .description(
    'Changes the property values of a contact, or removes one with a null value. The email address of a contact cannot change after it is added.',
  )
  .argument('<contact-id>', 'The contactId')
  .option(
    '--email <value>',
    "The contact's current address, in any letter case. The address cannot be changed: a different address is refused with the error code contact_email_immutable.",
  )
  .option(
    '--properties <value>',
    'Contact properties keyed by name, matched exactly. A null value removes the property.',
  )
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly contacts update ct_01kabn43yqyxn2bx4ve84mczd3 --properties \'{"plan":"pro"}\'\n  $ cat payload.json | nuntly contacts update ct_01kabn43yqyxn2bx4ve84mczd3 --file -\n  $ nuntly contacts update ct_01kabn43yqyxn2bx4ve84mczd3 --file payload.json',
  )
  .action(async (contactId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        email: opts.email,
        properties: opts.properties != null ? JSON.parse(opts.properties as string) : undefined,
      });
      const result = await withSpinner('Updating...', () =>
        nuntly.contacts.update(contactId, body as UpdateContactRequest),
      );
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });
