import * as vscode from 'vscode';
import { TextDecoder } from 'util';

export class WaypointDecorationProvider
  implements vscode.FileDecorationProvider
{
  private _onDidChangeFileDecorations: vscode.EventEmitter<
    vscode.Uri | undefined
  > = new vscode.EventEmitter<vscode.Uri | undefined>();
  readonly onDidChangeFileDecorations: vscode.Event<vscode.Uri | undefined> =
    this._onDidChangeFileDecorations.event;

  // Cache simples: Guarda quais caminhos (strings) têm waypoints
  private markedFiles: Set<string> = new Set();

  constructor() {
    // Já faz uma varredura inicial ao criar
    this.updateCache();
  }

  async updateCache() {
    this.markedFiles.clear();
    // Usa o "findFiles" que é muito rápido para achar arquivos no projeto
    const files = await vscode.workspace.findFiles('**/*');

    for (const uri of files) {
      try {
        // Lê arquivo
        const rawData = await vscode.workspace.fs.readFile(uri);
        const text = new TextDecoder('utf-8').decode(rawData);
        // Se tiver waypoint, adiciona no cache
        if (text.includes('// @waypoint')) {
          this.markedFiles.add(uri.fsPath);
        }
      } catch (e) {}
    }
    // Avisa o VS Code para repintar os badges
    this._onDidChangeFileDecorations.fire(undefined);
  }

  refresh(): void {
    this.updateCache();
  }

  provideFileDecoration(uri: vscode.Uri): vscode.FileDecoration | undefined {
    // Se for um ARQUIVO exato que está marcado
    if (this.markedFiles.has(uri.fsPath)) {
      return {
        badge: 'W',
        tooltip: 'Waypoint Localizado',
        color: new vscode.ThemeColor('charts.purple'),
      };
    }

    // Se for uma PASTA (ou seja, se algum arquivo marcado começa com esse caminho)
    // Ex: Pasta /src/auth deve acender se /src/auth/login.ts estiver marcado
    for (const markedPath of this.markedFiles) {
      // Verifica se o caminho do arquivo marcado "contém" o caminho desta pasta
      // Adicionamos o separador do sistema para evitar falsos positivos (ex: pasta "auth" vs "auth-service")
      if (
        markedPath.startsWith(
          uri.fsPath + (process.platform === 'win32' ? '\\' : '/')
        )
      ) {
        return {
          badge: '•', // Uma bolinha discreta para pastas
          tooltip: 'Contém Waypoints internos',
          color: new vscode.ThemeColor('charts.purple'),
        };
      }
    }

    return undefined;
  }
}
