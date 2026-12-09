import React from "react";
import { getRuntimeDiagnostics, isChunkError, observeRuntimeErrors, recordRuntimeError } from "../utils/runtimeDiagnostics";
import { prepareRecoveryReload } from "../utils/pageRecovery";
import { retryResultStorage } from "../utils/resultSync";

export default class AppErrorBoundary extends React.Component {
  state = { error: null, reloading: false, saveBlocked: false, diagnostics: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { recordRuntimeError(error, isChunkError(error) ? "chunk" : "render"); }
  componentDidMount() { this.stop = observeRuntimeErrors(error => this.setState({ error })); }
  componentWillUnmount() { this.stop?.(); }
  reload = async () => {
    this.setState({ reloading: true, saveBlocked: false });
    try {
      await retryResultStorage();
      await prepareRecoveryReload();
    } catch { this.setState({ reloading: false, saveBlocked: true }); }
  };
  render() {
    if (!this.state.error) return this.props.children;
    return <main role="alert" style={{ minHeight: "100vh", display: "grid", placeContent: "center", padding: 24, background: "#fff8ee", color: "#61431b" }}>
      <h1>畫面暫時無法顯示</h1>
      <p>{isChunkError(this.state.error) ? "頁面資源載入失敗，請重新載入。" : "頁面發生執行錯誤，請重新載入或聯絡管理者。"}</p>
      <p>重新載入會保留此裝置已暫存的紀錄。請勿清除瀏覽器資料。</p>
      {this.state.saveBlocked && <p>本機紀錄尚未保存完成，請重試保存或聯絡管理者，暫勿關閉此頁。</p>}
      <button type="button" disabled={this.state.reloading} onClick={this.reload}>{this.state.reloading ? "正在保存紀錄…" : "重新載入"}</button>
      <details><summary>開發者診斷</summary><button onClick={() => this.setState({ diagnostics: getRuntimeDiagnostics() })}>顯示診斷</button>
        {this.state.diagnostics && <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(this.state.diagnostics, null, 2)}</pre>}</details>
    </main>;
  }
}
