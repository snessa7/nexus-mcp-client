#!/usr/bin/env node

/**
 * MCP Client for Seth's MCP System
 * Connects to multiple MCP servers and provides unified interface
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { program } from 'commander';
import chalk from 'chalk';
import inquirer from 'inquirer';

class MCPSystemClient {
  constructor() {
    this.clients = new Map();
    this.availableTools = new Map();
    this.serverConfigs = {
      // Your existing MCP servers
      'system': {
        command: 'node',
        args: ['/Users/sethpaonessa/Desktop/LIVE/mcp-system/server.js']
      },
      'apple-mcp': {
        command: 'npx',
        args: ['apple-mcp']
      },
      'apple-reminders': {
        command: 'npx', 
        args: ['apple-reminders']
      }
      // Add other servers from your system
    };
  }

  async initialize() {
    console.log(chalk.blue('🚀 Initializing MCP System Client...'));
    
    for (const [name, config] of Object.entries(this.serverConfigs)) {
      try {
        await this.connectServer(name, config);
        console.log(chalk.green(`✅ Connected to ${name}`));
      } catch (error) {
        console.log(chalk.yellow(`⚠️  Failed to connect to ${name}: ${error.message}`));
      }
    }

    await this.discoverTools();
    console.log(chalk.green(`🎉 Client ready! Connected to ${this.clients.size} servers`));
  }

  async connectServer(name, config) {
    const transport = new StdioClientTransport({
      command: config.command,
      args: config.args
    });

    const client = new Client({
      name: `seth-mcp-client-${name}`,
      version: '1.0.0'
    }, {
      capabilities: {
        sampling: {}
      }
    });

    await client.connect(transport);
    this.clients.set(name, client);
  }

  async discoverTools() {
    console.log(chalk.blue('🔍 Discovering available tools...'));
    
    for (const [serverName, client] of this.clients) {
      try {
        const result = await client.request(
          { method: 'tools/list' },
          { type: 'object' }
        );
        
        if (result.tools) {
          for (const tool of result.tools) {
            this.availableTools.set(
              `${serverName}:${tool.name}`, 
              { ...tool, server: serverName }
            );
          }
        }
      } catch (error) {
        console.log(chalk.yellow(`Failed to list tools for ${serverName}`));
      }
    }
  }

  async executeTool(serverName, toolName, arguments = {}) {
    const client = this.clients.get(serverName);
    if (!client) {
      throw new Error(`Server ${serverName} not connected`);
    }

    console.log(chalk.blue(`🔧 Executing ${serverName}:${toolName}...`));
    
    const result = await client.request({
      method: 'tools/call',
      params: {
        name: toolName,
        arguments
      }
    }, { type: 'object' });

    return result;
  }

  async interactiveMode() {
    console.log(chalk.green('🎯 Interactive Mode - Type "help" for commands'));
    
    while (true) {
      const { action } = await inquirer.prompt([{
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          'List available tools',
          'Execute a tool',
          'System information',
          'Send message to Apple',
          'List reminders',
          'Exit'
        ]
      }]);

      switch (action) {
        case 'List available tools':
          await this.listTools();
          break;
        case 'Execute a tool':
          await this.promptToolExecution();
          break;
        case 'System information':
          await this.getSystemInfo();
          break;
        case 'Send message to Apple':
          await this.sendAppleMessage();
          break;
        case 'List reminders':
          await this.listReminders();
          break;
        case 'Exit':
          console.log(chalk.blue('👋 Goodbye!'));
          process.exit(0);
      }
    }
  }

  async listTools() {
    console.log(chalk.blue('\n📋 Available Tools:'));
    for (const [key, tool] of this.availableTools) {
      console.log(chalk.white(`  ${key}: ${tool.description}`));
    }
    console.log();
  }

  async getSystemInfo() {
    try {
      const result = await this.executeTool('system', 'system_info');
      console.log(chalk.green('💻 System Information:'));
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.log(chalk.red(`Error: ${error.message}`));
    }
  }

  async sendAppleMessage() {
    const { recipient, message } = await inquirer.prompt([
      {
        type: 'input',
        name: 'recipient',
        message: 'Recipient:'
      },
      {
        type: 'input', 
        name: 'message',
        message: 'Message:'
      }
    ]);

    try {
      const result = await this.executeTool('apple-mcp', 'messages_compose_message', {
        recipient,
        message,
        auto: true
      });
      console.log(chalk.green('📱 Message sent!'));
    } catch (error) {
      console.log(chalk.red(`Error: ${error.message}`));
    }
  }

  async listReminders() {
    try {
      const result = await this.executeTool('apple-reminders', 'list_reminders');
      console.log(chalk.green('📝 Reminders:'));
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.log(chalk.red(`Error: ${error.message}`));
    }
  }

  async promptToolExecution() {
    const tools = Array.from(this.availableTools.keys());
    
    const { selectedTool } = await inquirer.prompt([{
      type: 'list',
      name: 'selectedTool',
      message: 'Select a tool to execute:',
      choices: tools
    }]);

    const [serverName, toolName] = selectedTool.split(':');
    const tool = this.availableTools.get(selectedTool);
    
    // Simple argument collection (extend as needed)
    const { args } = await inquirer.prompt([{
      type: 'input',
      name: 'args',
      message: 'Arguments (JSON):',
      default: '{}'
    }]);

    try {
      const arguments = JSON.parse(args);
      const result = await this.executeTool(serverName, toolName, arguments);
      console.log(chalk.green('✅ Result:'));
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.log(chalk.red(`Error: ${error.message}`));
    }
  }
}

// CLI Commands
program
  .name('mcp-client')
  .description('Seth\'s MCP System Client')
  .version('1.0.0');

program
  .command('interactive')
  .description('Start interactive mode')
  .action(async () => {
    const client = new MCPSystemClient();
    await client.initialize();
    await client.interactiveMode();
  });

program
  .command('tools')
  .description('List available tools')
  .action(async () => {
    const client = new MCPSystemClient();
    await client.initialize();
    await client.listTools();
  });

program
  .command('execute')
  .description('Execute a specific tool')
  .option('-s, --server <server>', 'Server name')
  .option('-t, --tool <tool>', 'Tool name')
  .option('-a, --args <args>', 'Arguments (JSON)', '{}')
  .action(async (options) => {
    const client = new MCPSystemClient();
    await client.initialize();
    
    try {
      const args = JSON.parse(options.args);
      const result = await client.executeTool(options.server, options.tool, args);
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

// Default to interactive mode
if (process.argv.length === 2) {
  program.parse(['node', 'client.js', 'interactive']);
} else {
  program.parse();
}