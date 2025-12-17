"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.WaypointProvider = exports.WaypointItem = exports.FileItem = void 0;
const vscode = __importStar(require("vscode"));
const util_1 = require("util"); // Necessário para ler arquivos do disco
// --- TIPO 1: O Arquivo (O Container/Pai) ---
class FileItem extends vscode.TreeItem {
    resourceUri;
    children;
    constructor(resourceUri, // O caminho do arquivo
    children // Os waypoints dentro dele
    ) {
        super(resourceUri, vscode.TreeItemCollapsibleState.Expanded); // Já começa aberto
        this.resourceUri = resourceUri;
        this.children = children;
        this.tooltip = this.resourceUri.fsPath;
        this.description = true; // Mostra o caminho reduzido (cinza)
    }
}
exports.FileItem = FileItem;
// --- TIPO 2: O Waypoint (O Item/Filho) ---
class WaypointItem extends vscode.TreeItem {
    label;
    line;
    fileUri;
    constructor(label, line, fileUri) {
        super(label, vscode.TreeItemCollapsibleState.None); // Não tem filhos
        this.label = label;
        this.line = line;
        this.fileUri = fileUri;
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
exports.WaypointItem = WaypointItem;
// --- O RECEPCIONISTA (Lógica Principal) ---
class WaypointProvider {
    _onDidChangeTreeData = new vscode.EventEmitter();
    onDidChangeTreeData = this._onDidChangeTreeData.event;
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    // A MÁGICA HIERÁRQUICA
    getChildren(element) {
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
    async findAllWaypointsInWorkspace() {
        const items = [];
        // 1. Procurar arquivos no projeto (Excluindo node_modules, git, etc para não travar)
        // O padrão '{**/*}' pega tudo. O segundo argumento é o "exclude".
        const files = await vscode.workspace.findFiles('**/*', '**/{node_modules,.git,dist,out,build}/**');
        // 2. Ler arquivo por arquivo (Radar)
        for (const uri of files) {
            try {
                // Lê o conteúdo bruto do arquivo
                const rawData = await vscode.workspace.fs.readFile(uri);
                const text = new util_1.TextDecoder('utf-8').decode(rawData);
                // Regex para encontrar os waypoints
                const regEx = /\/\/\s*@waypoint\s+(.*)/g;
                let match;
                const fileWaypoints = [];
                while ((match = regEx.exec(text))) {
                    // Calcula a linha baseada na posição do caractere
                    const line = text.substring(0, match.index).split('\n').length - 1;
                    fileWaypoints.push(new WaypointItem(match[1], line, uri));
                }
                // Se achou waypoints nesse arquivo, adiciona na lista principal
                if (fileWaypoints.length > 0) {
                    items.push(new FileItem(uri, fileWaypoints));
                }
            }
            catch (error) {
                console.error(`Erro ao ler arquivo ${uri.fsPath}:`, error);
            }
        }
        return items;
    }
}
exports.WaypointProvider = WaypointProvider;
//# sourceMappingURL=waypoint-provider.js.map