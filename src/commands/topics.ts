import { Command } from '@commander-js/extra-typings';
import type { CreateTopicRequest, UpdateTopicRequest } from '@nuntly/sdk';
import { confirmAction, createNuntlyClient } from '../auth.js';
import { resolveBody } from '../files.js';
import { parseFormat, printError, printResult } from '../output.js';
import { withSpinner } from '../spinner.js';

export const topicsCommand = new Command('topics').description('Topics resource.');

const membershipsSub = new Command('memberships');
topicsCommand.addCommand(membershipsSub);

membershipsSub
  .command('list')
  .description(
    'Lists the contacts with a subscription state set for a topic, subscribed or unsubscribed. Every other contact is subscribed to the topic by default.',
  )
  .argument('<topic-id>', 'The topicId')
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
    "\nExample:\n  $ nuntly topics memberships list tpc_01kabn43yqyxn2bx4ve84mczd3\n  $ nuntly topics memberships list tpc_01kabn43yqyxn2bx4ve84mczd3 --format json | jq '.data[].id'",
  )
  .action(async (topicId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      if (opts.all) {
        const page = await withSpinner('Loading...', () =>
          nuntly.topics.memberships.list(topicId, {
            cursor: opts.cursor,
            limit: opts.limit ? Number(opts.limit) : undefined,
          }),
        );
        const all = [] as typeof page.data;
        for await (const item of page) all.push(item);
        printResult({ data: all, nextCursor: null }, opts);
      } else {
        const page = await withSpinner('Loading...', () =>
          nuntly.topics.memberships.list(topicId, {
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

topicsCommand
  .command('create')
  .description(
    'Creates a topic, such as a newsletter or product updates, that contacts can unsubscribe from without leaving your other emails. All start subscribed.',
  )
  .option('--name <value>', 'A name for the topic, shown to your team. Stored lowercased and trimmed. (required)')
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly topics create --name "product updates"\n  $ cat payload.json | nuntly topics create --file -\n  $ nuntly topics create --file payload.json',
  )
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        name: opts.name,
      });
      const result = await withSpinner('Creating...', () => nuntly.topics.create(body as CreateTopicRequest));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

topicsCommand
  .command('delete')
  .description(
    'Deletes a topic. Refused while a contact is unsubscribed from it, or until every broadcast that uses the topic is sent or failed.',
  )
  .argument('<topic-id>', 'The topicId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly topics delete tpc_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (topicId, opts, cmd) => {
    try {
      const { nuntly, globals } = createNuntlyClient(cmd);
      if (!(await confirmAction('delete', 'topic', topicId, !!globals.yes))) return;
      const result = await withSpinner('Deleting...', () => nuntly.topics.delete(topicId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

topicsCommand
  .command('list')
  .description(
    'Lists your topics, newest first. Topics let contacts unsubscribe from one kind of email, such as a newsletter, and keep getting the others.',
  )
  .option('--cursor <cursor>', 'Pagination cursor')
  .option('--limit <limit>', 'The maximum number of results to return, from 1 to 30. Defaults to 30.')
  .option('--all', 'Fetch all pages (auto-paginate)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', "\nExample:\n  $ nuntly topics list\n  $ nuntly topics list --format json | jq '.data[].id'")
  .action(async (opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      if (opts.all) {
        const page = await withSpinner('Loading...', () =>
          nuntly.topics.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        const all = [] as typeof page.data;
        for await (const item of page) all.push(item);
        printResult({ data: all, nextCursor: null }, opts);
      } else {
        const page = await withSpinner('Loading...', () =>
          nuntly.topics.list({ cursor: opts.cursor, limit: opts.limit ? Number(opts.limit) : undefined }),
        );
        printResult({ data: page.data, nextCursor: page.nextCursor }, opts);
      }
    } catch (error) {
      printError(error, opts);
    }
  });

topicsCommand
  .command('retrieve')
  .description(
    'Retrieves a topic with its name and the dates it was created and last changed. List its memberships to see who unsubscribed from it.',
  )
  .argument('<topic-id>', 'The topicId')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText('after', '\nExample:\n  $ nuntly topics retrieve tpc_01kabn43yqyxn2bx4ve84mczd3')
  .action(async (topicId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const result = await withSpinner('Loading...', () => nuntly.topics.retrieve(topicId));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });

topicsCommand
  .command('update')
  .description(
    'Renames a topic. Each topic name is unique in your organization, so a name already used by another topic is refused. Subscriptions are kept.',
  )
  .argument('<topic-id>', 'The topicId')
  .option('--name <value>', 'A name for the topic, shown to your team. Stored lowercased and trimmed. (required)')
  .option('--file <path>', 'Read JSON body from file (use - for stdin)')
  .option('--format <fmt>', 'Output format: json, raw, yaml, csv, markdown, table, quiet', parseFormat)
  .option('-q, --quiet', 'Shorthand for --format quiet')
  .option('--raw', 'Shorthand for --format raw')
  .option('--fields <fields>', 'Comma-separated list of fields to display')
  .option('--no-header', 'Omit column headers in table/csv output')
  .addHelpText(
    'after',
    '\nExample:\n  $ nuntly topics update tpc_01kabn43yqyxn2bx4ve84mczd3 --name "product updates"\n  $ cat payload.json | nuntly topics update tpc_01kabn43yqyxn2bx4ve84mczd3 --file -\n  $ nuntly topics update tpc_01kabn43yqyxn2bx4ve84mczd3 --file payload.json',
  )
  .action(async (topicId, opts, cmd) => {
    try {
      const { nuntly } = createNuntlyClient(cmd);
      const body = resolveBody(opts.file, {
        name: opts.name,
      });
      const result = await withSpinner('Updating...', () => nuntly.topics.update(topicId, body as UpdateTopicRequest));
      printResult(result, opts);
    } catch (error) {
      printError(error, opts);
    }
  });
