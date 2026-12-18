import { jsx as _jsx } from "react/jsx-runtime";
/**
 * 前端入口 — 挂载 React SPA。
 *
 * 配置 ConfigProvider（zhCN locale），提供 Ant Design 全局中文本地化。
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, App as AntdApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { App } from './App';
import './styles/global.css';
const theme = {
    token: {
        colorPrimary: '#1677ff',
        borderRadius: 6,
        fontSize: 14,
    },
};
const rootEl = document.getElementById('root');
if (!rootEl) {
    throw new Error('Root element #root not found');
}
ReactDOM.createRoot(rootEl).render(_jsx(React.StrictMode, { children: _jsx(ConfigProvider, { locale: zhCN, theme: theme, children: _jsx(AntdApp, { children: _jsx(App, {}) }) }) }));
//# sourceMappingURL=main.js.map