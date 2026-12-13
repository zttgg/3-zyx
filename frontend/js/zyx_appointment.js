/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_appointment.js —— 我的预约页：标签切换记录与开播通知设置按钮
 */
(function () {
  'use strict';

  const zyxToggleButtons = document.querySelectorAll('[data-zyx-appointment-toggle]');

  zyxToggleButtons.forEach(function (zyxButton) {
    zyxButton.addEventListener('click', function () {
      const zyxIsSet = zyxButton.dataset.zyxAppointmentToggle === '1';
      const zyxNextSet = !zyxIsSet;
      zyxButton.dataset.zyxAppointmentToggle = zyxNextSet ? '1' : '0';
      zyxButton.textContent = zyxNextSet ? '已设置' : '设置';
      console.log('[开播通知]', zyxButton.dataset.zyxAppointmentName, zyxNextSet ? '已设置' : '已取消');
    });
  });

  document.querySelectorAll('input[name="zyx_appointment_tab"]').forEach(function (zyxInput) {
    zyxInput.addEventListener('change', function (zyxEvent) {
      console.log('[预约标签]', zyxEvent.target.value);
    });
  });
})();
