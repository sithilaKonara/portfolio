(function () {
  const input = document.getElementById('terminalInput');
  const output = document.getElementById('output');
  const terminalBody = document.getElementById('terminalBody');
  if (!input || !output || !terminalBody) return;

  // Built from src/data by InteractiveTerminal.astro
  const { commands, aliases, targets } = JSON.parse(document.getElementById('terminalData').textContent);

  const history = [];
  let historyIndex = 0;

  const builtins = {
    help: ['Show this list', () => [
      'Available commands:', '',
      ...Object.entries({ ...commands, ...builtins }).map(([name, [description]]) => `  ${name.padEnd(17)}${description}`),
    ].join('\n')],
    open: ['Open a page, e.g. open notes', (target) => {
      if (!Object.hasOwn(targets, target)) return `Usage: open <${Object.keys(targets).join('|')}>`;
      const url = targets[target];
      if (url.startsWith('/')) location.href = url;
      else window.open(url, '_blank', 'noopener');
      return `Opening ${url}`;
    }],
    history: ['Commands you have typed', () => history.map((c, i) => `${String(i + 1).padStart(3)}  ${c}`).join('\n')],
    clear: ['Clear the terminal (Ctrl+L)', () => { output.replaceChildren(); }],
  };

  // Plain text in, text nodes and links out: typed input is never parsed as HTML
  const linkify = (text) =>
    text.split(/(https?:\/\/\S+|[\w.]+@[\w.]+\w|(?<=\s)\/[a-z][\w/-]*)/).map((part, i) => {
      if (i % 2 === 0) return part;
      const a = document.createElement('a');
      a.textContent = part;
      a.href = part.includes('://') || part.startsWith('/') ? part : `mailto:${part}`;
      if (part.startsWith('http')) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      return a;
    });

  const print = (className, nodes, prompt) => {
    const line = document.createElement('div');
    line.className = 'line';
    if (prompt) {
      const mark = document.createElement('span');
      mark.className = 'prompt';
      mark.textContent = '❯';
      line.append(mark);
    }
    const text = document.createElement('span');
    text.className = `response ${className}`;
    text.append(...nodes);
    line.append(text);
    output.append(line);
    return line;
  };

  const run = (typed) => {
    const command = Object.hasOwn(aliases, typed) ? aliases[typed] : typed;
    const [name, ...args] = command.split(' ');
    const start = print('text-white', [typed], true);

    let response;
    if (Object.hasOwn(commands, command)) response = commands[command][1].join('\n');
    else if (Object.hasOwn(builtins, name)) response = builtins[name][1](args.join(' '));
    else response = `Command not found: "${typed}". Type 'help' for available commands.`;

    if (response) print('text-secondary-container', linkify(`${response}\n`));
    // Long output starts at its first line; short output still ends at the prompt
    terminalBody.scrollTop += start.getBoundingClientRect().top - terminalBody.getBoundingClientRect().top - 12;
  };

  const complete = () => {
    const typed = input.value.toLowerCase();
    const names = [...Object.keys(commands), ...Object.keys(builtins), ...Object.keys(targets).map((t) => `open ${t}`)];
    const matches = names.filter((n) => n.startsWith(typed));
    if (!matches.length) return;
    let prefix = matches[0];
    while (!matches.every((m) => m.startsWith(prefix))) prefix = prefix.slice(0, -1);
    if (prefix !== typed) input.value = prefix;
    else if (matches.length > 1) {
      print('text-secondary-container', [matches.join('   ')]);
      terminalBody.scrollTop = terminalBody.scrollHeight;
    }
  };

  document.getElementById('terminalContainer').addEventListener('click', () => {
    // Keep a text selection so output can be copied
    if (!getSelection().toString()) input.focus();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const command = input.value.trim().toLowerCase().replace(/\s+/g, ' ');
      input.value = '';
      if (!command) return;
      history.push(command);
      historyIndex = history.length;
      run(command);
    } else if (e.key === 'Tab' && !e.shiftKey && input.value) {
      // An empty prompt lets Tab move focus as usual
      e.preventDefault();
      complete();
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      output.replaceChildren();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      historyIndex = Math.min(history.length, Math.max(0, historyIndex + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[historyIndex] ?? '';
    }
  });
})();
