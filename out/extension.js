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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const waypoint_provider_1 = require("./waypoint-provider");
const waypoint_decoration_provider_1 = require("./waypoint-decoration-provider");
const doc_generator_1 = require("./doc-generator");
function activate(context) {
    console.log('Code Wayfinder: Ativado (Modo Seguro).');
    // --- 1. VARIÁVEIS DE ESTADO ---
    let activeEditor = vscode.window.activeTextEditor;
    let waypointDecorationType;
    let throttleTimer = undefined;
    // --- 2. SETUP DOS PROVIDERS ---
    const waypointProvider = new waypoint_provider_1.WaypointProvider();
    vscode.window.registerTreeDataProvider('wayfinder-list', waypointProvider);
    const decorationProvider = new waypoint_decoration_provider_1.WaypointDecorationProvider();
    context.subscriptions.push(vscode.window.registerFileDecorationProvider(decorationProvider));
    const docGenerator = new doc_generator_1.DocGenerator();
    // --- 3. FUNÇÕES DE ATUALIZAÇÃO (DIVIDIDAS) ---
    // A. LEVE: Só pinta o arquivo que está na tela (Roda ao digitar)
    function updateActiveEditorDecorations() {
        if (!activeEditor)
            return;
        if (!waypointDecorationType)
            return;
        const regEx = /\/\/\s*@waypoint.*/g;
        const text = activeEditor.document.getText();
        const waypoints = [];
        let match;
        while ((match = regEx.exec(text))) {
            const startPos = activeEditor.document.positionAt(match.index);
            const endPos = activeEditor.document.positionAt(match.index + match[0].length);
            waypoints.push({ range: new vscode.Range(startPos, endPos) });
        }
        activeEditor.setDecorations(waypointDecorationType, waypoints);
    }
    // B. PESADA: Varre o projeto e atualiza Sidebar/Badges (Roda SÓ ao Salvar)
    function updateProjectState() {
        waypointProvider.refresh();
        decorationProvider.refresh();
    }
    // --- 4. CARREGAMENTO DE ESTILOS ---
    async function loadStyles() {
        if (waypointDecorationType) {
            waypointDecorationType.dispose();
        }
        let bgColor = '#4A4357';
        let borderColor = '#7F7596';
        let rulerColor = '#D8B4E2';
        let fontColor = '#F2F2F2';
        const config = vscode.workspace.getConfiguration('codeWayfinder');
        bgColor = config.get('backgroundColor') || bgColor;
        borderColor = config.get('borderColor') || borderColor;
        rulerColor = config.get('rulerColor') || rulerColor;
        fontColor = config.get('fontColor') || fontColor;
        // Tenta ler do wayfinder.json
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders) {
            try {
                const rootUri = workspaceFolders[0].uri;
                const configUri = vscode.Uri.joinPath(rootUri, 'wayfinder.json');
                const rawData = await vscode.workspace.fs.readFile(configUri);
                // @ts-ignore
                const text = new TextDecoder('utf-8').decode(rawData);
                const jsonConfig = JSON.parse(text);
                if (jsonConfig.backgroundColor)
                    bgColor = jsonConfig.backgroundColor;
                if (jsonConfig.borderColor)
                    borderColor = jsonConfig.borderColor;
                if (jsonConfig.rulerColor)
                    rulerColor = jsonConfig.rulerColor;
                if (jsonConfig.fontColor)
                    fontColor = jsonConfig.fontColor;
            }
            catch (e) { }
        }
        waypointDecorationType = vscode.window.createTextEditorDecorationType({
            isWholeLine: true,
            backgroundColor: bgColor,
            border: `1px solid ${borderColor}`,
            borderRadius: '3px',
            overviewRulerColor: rulerColor,
            overviewRulerLane: vscode.OverviewRulerLane.Right,
            color: fontColor,
            fontWeight: 'bold',
        });
        // Aplica imediatamente no editor atual
        updateActiveEditorDecorations();
    }
    // Carrega primeira vez
    loadStyles();
    // --- 5. COMANDOS ---
    vscode.commands.registerCommand('code-wayfinder.jumpTo', (uri, line) => {
        vscode.workspace.openTextDocument(uri).then((doc) => {
            vscode.window.showTextDocument(doc).then((editor) => {
                const range = new vscode.Range(line, 0, line, 0);
                editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
                editor.selection = new vscode.Selection(range.start, range.end);
            });
        });
    });
    vscode.commands.registerCommand('code-wayfinder.generateDocs', () => {
        docGenerator.generate();
    });
    // --- 6. GATILHOS (LISTENERS) CORRIGIDOS ---
    // GATILHO 1: Digitação (Debounce 200ms) -> Só pinta a tela (LEVE)
    function triggerFastUpdate() {
        if (throttleTimer) {
            clearTimeout(throttleTimer);
        }
        throttleTimer = setTimeout(() => {
            updateActiveEditorDecorations();
        }, 200);
    }
    if (activeEditor)
        triggerFastUpdate();
    vscode.window.onDidChangeActiveTextEditor((editor) => {
        activeEditor = editor;
        if (editor)
            triggerFastUpdate();
    }, null, context.subscriptions);
    vscode.workspace.onDidChangeTextDocument((event) => {
        if (activeEditor && event.document === activeEditor.document) {
            triggerFastUpdate();
        }
    }, null, context.subscriptions);
    // GATILHO 2: Salvamento -> Atualiza o Mapa do Projeto (PESADO)
    vscode.workspace.onDidSaveTextDocument(() => {
        updateActiveEditorDecorations(); // Garante visual
        updateProjectState(); // Varre projeto
    });
    // GATILHO 3: Configuração -> Recarrega estilos
    vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration('codeWayfinder')) {
            loadStyles();
        }
    }, null, context.subscriptions);
    // Monitorar wayfinder.json
    const fileWatcher = vscode.workspace.createFileSystemWatcher('**/wayfinder.json');
    fileWatcher.onDidChange(() => loadStyles());
    fileWatcher.onDidCreate(() => loadStyles());
    fileWatcher.onDidDelete(() => loadStyles());
    context.subscriptions.push(fileWatcher);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map