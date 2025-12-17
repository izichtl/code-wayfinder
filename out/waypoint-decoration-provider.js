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
exports.WaypointDecorationProvider = void 0;
const vscode = __importStar(require("vscode"));
const util_1 = require("util");
class WaypointDecorationProvider {
    _onDidChangeFileDecorations = new vscode.EventEmitter();
    onDidChangeFileDecorations = this._onDidChangeFileDecorations.event;
    // Cache simples: Guarda quais caminhos (strings) têm waypoints
    markedFiles = new Set();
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
                const text = new util_1.TextDecoder('utf-8').decode(rawData);
                // Se tiver waypoint, adiciona no cache
                if (text.includes('// @waypoint')) {
                    this.markedFiles.add(uri.fsPath);
                }
            }
            catch (e) { }
        }
        // Avisa o VS Code para repintar os badges
        this._onDidChangeFileDecorations.fire(undefined);
    }
    refresh() {
        this.updateCache();
    }
    provideFileDecoration(uri) {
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
            if (markedPath.startsWith(uri.fsPath + (process.platform === 'win32' ? '\\' : '/'))) {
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
exports.WaypointDecorationProvider = WaypointDecorationProvider;
//# sourceMappingURL=waypoint-decoration-provider.js.map