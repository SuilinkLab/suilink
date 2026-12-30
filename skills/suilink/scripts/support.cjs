'use strict';
// Evidence describes Suilink coverage, not a vendor-wide compatibility claim.
module.exports={
  f265:['one-unit','MiFi-F265','一台实机。只读状态、Wi-Fi 设备数、清单与接口总流量。没有单设备速率。','One unit. Status, Wi-Fi device count, client list and aggregate traffic. No per-device rate.'],
  zte:['simulated','ZTE goform','模拟验证。部分固件公开的状态与计数器。','Simulated. Public status and counters on some firmware.'],
  tozed:['hint','Tozed ZLT','仅识别。检查公开型号字段。','Recognition only. Checks for a public model field.'],
  huawei:['simulated','Huawei HiLink','模拟验证。公开状态、Wi-Fi 设备数与流量。','Simulated. Public status, Wi-Fi device count and traffic.'],
  wrt:['simulated','OpenWrt / LuCI','模拟验证。可信 HTTPS ubus 的 WAN 读数。指定 AP 可尝试 iwinfo 关联清单和终端速率。','Simulated. WAN over trusted HTTPS ubus. Optional iwinfo list and station rates for one specified AP.'],
  mi:['hint','Xiaomi','仅识别。管理页标题提示。','Recognition only. Title hint.'],
  tplink:['hint','TP-Link','仅识别。管理页标题提示。','Recognition only. Title hint.'],
  asus:['hint','ASUS','仅识别。管理页标题提示。','Recognition only. Title hint.'],
  fritz:['hint','FRITZ!Box','仅识别。管理页标题提示。','Recognition only. Title hint.']
};
