const path = require('node:path');

function desktopTarget(platform = process.platform, arch = process.arch) {
  if (platform === 'darwin' && arch === 'arm64') return { platform, arch, builderArgs: ['--mac', '--arm64'], directory: 'mac-arm64' };
  if (platform === 'win32' && arch === 'x64') return { platform, arch, builderArgs: ['--win', '--x64'], directory: 'win-unpacked' };
  throw Error('Build on an Apple Silicon Mac or a Windows x64 machine. Other desktop targets are not yet supported.');
}

function appLayout(output, platform = process.platform, productName = 'Personal Vault') {
  const paths = platform === 'win32' ? path.win32 : path.posix;
  if (platform === 'darwin') {
    const app = paths.join(output, `${productName}.app`);
    return { app, resources: paths.join(app, 'Contents', 'Resources'), executable: paths.join(app, 'Contents', 'MacOS', productName) };
  }
  if (platform === 'win32') return { app: output, resources: paths.join(output, 'resources'), executable: paths.join(output, `${productName}.exe`) };
  throw Error('Unsupported desktop platform.');
}

// Windows cannot execute npm.cmd without a command shell. Invoke npm's JS CLI
// through Node instead, keeping paths/arguments literal and shell execution off.
function commandInvocation(command, args, { platform = process.platform, execPath = process.execPath, npmExecPath = process.env.npm_execpath } = {}) {
  if (platform !== 'win32' || !['npm', 'npx'].includes(command)) return { command, args };
  if (!npmExecPath) throw Error('Run Windows desktop builds through npm run so the npm CLI path is available.');
  return { command: execPath, args: [npmExecPath, ...(command === 'npx' ? ['exec', '--no', '--', ...args.filter(arg => arg !== '--no-install')] : args)] };
}

module.exports = { desktopTarget, appLayout, commandInvocation };
