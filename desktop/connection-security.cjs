const fs = require('node:fs/promises');
const { execFileSync } = require('node:child_process');

function windowsAcl(file, operation) {
  // Encode data rather than interpolate a path into PowerShell source.
  const encodedPath = Buffer.from(file, 'utf8').toString('base64');
  const setup = `$ErrorActionPreference='Stop'; $p=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encodedPath}')); $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;`;
  const script = operation === 'protect'
    ? `$acl=New-Object Security.AccessControl.FileSecurity; $acl.SetAccessRuleProtection($true,$false); $acl.SetOwner($sid); $rule=New-Object Security.AccessControl.FileSystemAccessRule($sid,[Security.AccessControl.FileSystemRights]::FullControl,[Security.AccessControl.AccessControlType]::Allow); $acl.AddAccessRule($rule); Set-Acl -LiteralPath $p -AclObject $acl;`
    : `$acl=Get-Acl -LiteralPath $p; if(-not $acl.AreAccessRulesProtected){throw 'Inherited access'}; if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){throw 'Wrong owner'}; foreach($rule in $acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])){if($rule.AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow -and $rule.IdentityReference.Value -ne $sid.Value){throw 'Other principal has access'}};`;
  try {
    execFileSync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(setup + script, 'utf16le').toString('base64')], { windowsHide: true, encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch {
    throw Error('The Personal Vault connection file must be private to your Windows user.');
  }
}

async function protectConnectionFile(file) {
  if (process.platform === 'win32') windowsAcl(file, 'protect');
  else await fs.chmod(file, 0o600);
}

async function assertPrivateConnectionFile(file) {
  const metadata = await fs.lstat(file);
  if (!metadata.isFile() || metadata.isSymbolicLink()) throw Error('The Personal Vault connection must be a private regular file.');
  if (process.platform === 'win32') windowsAcl(file, 'check');
  else if ((metadata.mode & 0o077) !== 0 || metadata.uid !== process.getuid()) throw Error('The Personal Vault connection file must be private to your user.');
}

module.exports = { protectConnectionFile, assertPrivateConnectionFile };
