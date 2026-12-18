import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Loader2,
  Network,
  Route,
  Server,
  XCircle,
} from "lucide-react";
import type { ServiceStatus, ServiceRuntimeStatus } from "../types";

/** 前端调用后端服务状态接口的契约路径。 */
const STATUS_API_PATH = "/api/status";

type LoadPhase = "loading" | "success" | "error";

interface LoadedState {
  phase: LoadPhase;
  data: ServiceStatus | null;
  error: string | null;
}

const INITIAL_STATE: LoadedState = {
  phase: "loading",
  data: null,
  error: null,
};

/**
 * 解析 /api/status 响应，严格按技术契约字段校验。
 * 仅消费契约字段，不自行发明 API 行为。
 */
function parseServiceStatus(payload: unknown): ServiceStatus {
  if (typeof payload !== "object" || payload === null) {
    throw new Error("服务状态响应格式无效：期望 JSON 对象。");
  }

  const raw = payload as Record<string, unknown>;

  const status = raw.status;
  const url = raw.url;
  const protocol = raw.protocol;
  const port = raw.port;
  const basePath = raw.basePath;

  if (status !== "running" && status !== "failed") {
    throw new Error(
      `服务状态字段 status 非法：期望 running 或 failed，实际为 ${String(status)}。`,
    );
  }
  if (typeof url !== "string" || url.length === 0) {
    throw new Error("服务状态字段 url 非法：期望非空字符串。");
  }
  if (typeof protocol !== "string" || protocol.length === 0) {
    throw new Error("服务状态字段 protocol 非法：期望非空字符串。");
  }
  if (typeof port !== "number" || !Number.isFinite(port) || port <= 0) {
    throw new Error(`服务状态字段 port 非法：期望正整数，实际为 ${String(port)}。`);
  }
  if (typeof basePath !== "string" || basePath.length === 0) {
    throw new Error("服务状态字段 basePath 非法：期望非空字符串。");
  }

  return {
    status: status as ServiceRuntimeStatus,
    url,
    protocol,
    port,
    basePath,
  };
}

/**
 * 服务状态总览组件。
 *
 * 调用 GET /api/status，展示：服务运行状态、可访问 URL、协议类型（HTTP）、端口、基础访问路径。
 * - 加载态：启动进度提示。
 * - 成功态：展示地址和访问方式。
 * - 错误态：展示失败原因。
 */
export function StatusOverview(): JSX.Element {
  const [state, setState] = useState<LoadedState>(INITIAL_STATE);

  const fetchStatus = useCallback(async (): Promise<void> => {
    setState({ phase: "loading", data: null, error: null });

    try {
      const response = await fetch(STATUS_API_PATH, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(
          `服务状态接口返回错误：${response.status} ${response.statusText}。`,
        );
      }

      const payload: unknown = await response.json();
      const data = parseServiceStatus(payload);

      setState({ phase: "success", data, error: null });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "获取服务状态时发生未知错误。";
      setState({ phase: "error", data: null, error: message });
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  return (
    <section className="status-overview" aria-labelledby="status-overview-title">
      <div className="status-overview__header">
        <h1 id="status-overview-title" className="status-overview__title">
          服务状态总览
        </h1>
        <p className="status-overview__subtitle">
          展示系统服务的运行状态与可访问地址信息。
        </p>
      </div>

      {state.phase === "loading" && <StatusLoading />}

      {state.phase === "success" && state.data && (
        <StatusSuccess data={state.data} />
      )}

      {state.phase === "error" && (
        <StatusError message={state.error} onRetry={fetchStatus} />
      )}
    </section>
  );
}

function StatusLoading(): JSX.Element {
  return (
    <div className="status-card status-card--loading" role="status">
      <Loader2 className="status-card__spinner" size={28} aria-hidden="true" />
      <div className="status-card__body">
        <h2 className="status-card__heading">服务状态获取中</h2>
        <p className="status-card__text">正在调用 /api/status，请稍候……</p>
      </div>
    </div>
  );
}

function StatusSuccess({ data }: { data: ServiceStatus }): JSX.Element {
  const isRunning = data.status === "running";
  const statusLabel = isRunning ? "运行中" : "已失败";

  return (
    <div className="status-card status-card--success">
      <div className={`status-banner ${isRunning ? "status-banner--ok" : "status-banner--fail"}`}>
        {isRunning ? (
          <CheckCircle2 className="status-banner__icon" size={20} aria-hidden="true" />
        ) : (
          <XCircle className="status-banner__icon" size={20} aria-hidden="true" />
        )}
        <span className="status-banner__label">服务运行状态：{statusLabel}</span>
      </div>

      <dl className="status-grid">
        <div className="status-grid__item">
          <dt className="status-grid__label">
            <Globe className="status-grid__icon" size={18} aria-hidden="true" />
            可访问 URL
          </dt>
          <dd className="status-grid__value">
            <a href={data.url} target="_blank" rel="noreferrer noopener">
              {data.url}
            </a>
          </dd>
        </div>

        <div className="status-grid__item">
          <dt className="status-grid__label">
            <Network className="status-grid__icon" size={18} aria-hidden="true" />
            协议类型
          </dt>
          <dd className="status-grid__value">{data.protocol}</dd>
        </div>

        <div className="status-grid__item">
          <dt className="status-grid__label">
            <Server className="status-grid__icon" size={18} aria-hidden="true" />
            端口
          </dt>
          <dd className="status-grid__value">{data.port}</dd>
        </div>

        <div className="status-grid__item">
          <dt className="status-grid__label">
            <Route className="status-grid__icon" size={18} aria-hidden="true" />
            基础访问路径
          </dt>
          <dd className="status-grid__value">{data.basePath}</dd>
        </div>
      </dl>
    </div>
  );
}

function StatusError({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}): JSX.Element {
  return (
    <div className="status-card status-card--error" role="alert">
      <AlertTriangle className="status-card__alert-icon" size={28} aria-hidden="true" />
      <div className="status-card__body">
        <h2 className="status-card__heading">获取服务状态失败</h2>
        <p className="status-card__text">{message ?? "未知错误。"}</p>
        <button type="button" className="status-card__retry" onClick={onRetry}>
          重新获取状态
        </button>
      </div>
    </div>
  );
}
