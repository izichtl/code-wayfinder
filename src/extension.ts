import * as vscode from 'vscode';
import { WaypointProvider } from './waypoint-provider';
import { WaypointDecorationProvider } from './waypoint-decoration-provider';
import { DocGenerator } from './doc-generator';

export function activate(context: vscode.ExtensionContext) {
  console.log('Code Wayfinder: Ativado (Modo Seguro).');

  // --- 1. VARIÁVEIS DE ESTADO ---
  let activeEditor = vscode.window.activeTextEditor;
  let waypointDecorationType: vscode.TextEditorDecorationType;
  let throttleTimer: NodeJS.Timeout | undefined = undefined;

  // --- 2. SETUP DOS PROVIDERS ---
  const waypointProvider = new WaypointProvider();
  vscode.window.registerTreeDataProvider('wayfinder-list', waypointProvider);

  const decorationProvider = new WaypointDecorationProvider();
  context.subscriptions.push(
    vscode.window.registerFileDecorationProvider(decorationProvider)
  );

  const docGenerator = new DocGenerator();

  // --- 3. FUNÇÕES DE ATUALIZAÇÃO (DIVIDIDAS) ---

  // A. LEVE: Só pinta o arquivo que está na tela (Roda ao digitar)
  function updateActiveEditorDecorations() {
    if (!activeEditor) return;
    if (!waypointDecorationType) return;

    const regEx = /\/\/\s*@waypoint.*/g;
    const text = activeEditor.document.getText();
    const waypoints: vscode.DecorationOptions[] = [];

    let match;
    while ((match = regEx.exec(text))) {
      const startPos = activeEditor.document.positionAt(match.index);
      const endPos = activeEditor.document.positionAt(
        match.index + match[0].length
      );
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
    bgColor = config.get<string>('backgroundColor') || bgColor;
    borderColor = config.get<string>('borderColor') || borderColor;
    rulerColor = config.get<string>('rulerColor') || rulerColor;
    fontColor = config.get<string>('fontColor') || fontColor;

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

        if (jsonConfig.backgroundColor) bgColor = jsonConfig.backgroundColor;
        if (jsonConfig.borderColor) borderColor = jsonConfig.borderColor;
        if (jsonConfig.rulerColor) rulerColor = jsonConfig.rulerColor;
        if (jsonConfig.fontColor) fontColor = jsonConfig.fontColor;
      } catch (e) {}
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
  vscode.commands.registerCommand(
    'code-wayfinder.jumpTo',
    (uri: vscode.Uri, line: number) => {
      vscode.workspace.openTextDocument(uri).then((doc) => {
        vscode.window.showTextDocument(doc).then((editor) => {
          const range = new vscode.Range(line, 0, line, 0);
          editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
          editor.selection = new vscode.Selection(range.start, range.end);
        });
      });
    }
  );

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

  if (activeEditor) triggerFastUpdate();

  vscode.window.onDidChangeActiveTextEditor(
    (editor) => {
      activeEditor = editor;
      if (editor) triggerFastUpdate();
    },
    null,
    context.subscriptions
  );

  vscode.workspace.onDidChangeTextDocument(
    (event) => {
      if (activeEditor && event.document === activeEditor.document) {
        triggerFastUpdate();
      }
    },
    null,
    context.subscriptions
  );

  // GATILHO 2: Salvamento -> Atualiza o Mapa do Projeto (PESADO)
  vscode.workspace.onDidSaveTextDocument(() => {
    updateActiveEditorDecorations(); // Garante visual
    updateProjectState(); // Varre projeto
  });

  // GATILHO 3: Configuração -> Recarrega estilos
  vscode.workspace.onDidChangeConfiguration(
    (event) => {
      if (event.affectsConfiguration('codeWayfinder')) {
        loadStyles();
      }
    },
    null,
    context.subscriptions
  );

  // Monitorar wayfinder.json
  const fileWatcher =
    vscode.workspace.createFileSystemWatcher('**/wayfinder.json');
  fileWatcher.onDidChange(() => loadStyles());
  fileWatcher.onDidCreate(() => loadStyles());
  fileWatcher.onDidDelete(() => loadStyles());
  context.subscriptions.push(fileWatcher);
}

export function deactivate() {}
