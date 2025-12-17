import * as vscode from 'vscode';
import { TextDecoder } from 'util'; // Necessário para ler arquivos do disco

// --- TIPO 1: O Arquivo (O Container/Pai) ---
export class FileItem extends vscode.TreeItem {
  constructor(
    public readonly resourceUri: vscode.Uri, // O caminho do arquivo
    public readonly children: WaypointItem[] // Os waypoints dentro dele
  ) {
    super(resourceUri, vscode.TreeItemCollapsibleState.Expanded); // Já começa aberto
    this.tooltip = this.resourceUri.fsPath;
    this.description = true; // Mostra o caminho reduzido (cinza)
  }
}

// --- TIPO 2: O Waypoint (O Item/Filho) ---
export class WaypointItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly line: number,
    public readonly fileUri: vscode.Uri
  ) {
    super(label, vscode.TreeItemCollapsibleState.None); // Não tem filhos

    this.tooltip = `Linha ${line + 1}`;
    this.description = `Ln ${line + 1}`;
    this.iconPath = new vscode.ThemeIcon('bookmark'); // Ícone de marcador

    // Comando para abrir o arquivo e pular para a linha
    this.command = {
      command: 'code-wayfinder.jumpTo',
      title: 'Ir para',
      arguments: [fileUri, line],
    };
  }
}

// --- O RECEPCIONISTA (Lógica Principal) ---
export class WaypointProvider
  implements vscode.TreeDataProvider<FileItem | WaypointItem>
{
  private _onDidChangeTreeData: vscode.EventEmitter<
    FileItem | WaypointItem | undefined | null | void
  > = new vscode.EventEmitter<
    FileItem | WaypointItem | undefined | null | void
  >();
  readonly onDidChangeTreeData: vscode.Event<
    FileItem | WaypointItem | undefined | null | void
  > = this._onDidChangeTreeData.event;

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: FileItem | WaypointItem): vscode.TreeItem {
    return element;
  }

  // A MÁGICA HIERÁRQUICA
  getChildren(
    element?: FileItem | WaypointItem
  ): Thenable<FileItem[] | WaypointItem[]> {
    // CENÁRIO A: Se "element" existe, significa que o VS Code está perguntando:
    // "Quais são os filhos deste arquivo?"
    if (element instanceof FileItem) {
      return Promise.resolve(element.children);
    }

    // CENÁRIO B: Se "element" não existe, é a RAIZ. O VS Code pergunta:
    // "Quais arquivos têm waypoints no projeto todo?"
    return this.findAllWaypointsInWorkspace();
  }

  // Função pesada que varre o projeto (O "Radar")
  private async findAllWaypointsInWorkspace(): Promise<FileItem[]> {
    const items: FileItem[] = [];

    // 1. Procurar arquivos no projeto (Excluindo node_modules, git, etc para não travar)
    // O padrão '{**/*}' pega tudo. O segundo argumento é o "exclude".
    const files = await vscode.workspace.findFiles(
      '**/*',
      '**/{node_modules,.git,dist,out,build}/**'
    );

    // 2. Ler arquivo por arquivo (Radar)
    for (const uri of files) {
      try {
        // Lê o conteúdo bruto do arquivo
        const rawData = await vscode.workspace.fs.readFile(uri);
        const text = new TextDecoder('utf-8').decode(rawData);

        // Regex para encontrar os waypoints
        const regEx = /\/\/\s*@waypoint\s+(.*)/g;
        let match;
        const fileWaypoints: WaypointItem[] = [];

        while ((match = regEx.exec(text))) {
          // Calcula a linha baseada na posição do caractere
          const line = text.substring(0, match.index).split('\n').length - 1;
          fileWaypoints.push(new WaypointItem(match[1], line, uri));
        }

        // Se achou waypoints nesse arquivo, adiciona na lista principal
        if (fileWaypoints.length > 0) {
          items.push(new FileItem(uri, fileWaypoints));
        }
      } catch (error) {
        console.error(`Erro ao ler arquivo ${uri.fsPath}:`, error);
      }
    }

    return items;
  }
}
