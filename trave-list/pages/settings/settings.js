// pages/settings/settings.js
const app = getApp()

Page({
  data: {
    showAboutDialog: false
  },

  // 重置清单
  resetList() {
    wx.showModal({
      title: '重置清单',
      content: '确定要重置所有清单为默认状态吗？这将清除所有自定义物品。',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          const defaultCategories = app.getDefaultCategories()

          const currentTrip = {
            id: Date.now(),
            name: '我的旅行',
            createTime: new Date().toISOString(),
            categories: defaultCategories
          }

          wx.setStorageSync('currentTrip', currentTrip)

          wx.showToast({
            title: '重置成功',
            icon: 'success'
          })
        }
      }
    })
  },

  // 清除进度
  clearProgress() {
    wx.showModal({
      title: '清除进度',
      content: '确定要清除所有勾选进度吗？',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          const currentTrip = wx.getStorageSync('currentTrip')
          if (currentTrip && currentTrip.categories) {
            currentTrip.categories.forEach(category => {
              category.items.forEach(item => {
                item.checked = false
              })
            })

            wx.setStorageSync('currentTrip', currentTrip)

            wx.showToast({
              title: '清除成功',
              icon: 'success'
            })
          }
        }
      }
    })
  },

  // 导出数据
  exportData() {
    const currentTrip = wx.getStorageSync('currentTrip')
    if (!currentTrip) {
      wx.showToast({
        title: '暂无数据',
        icon: 'none'
      })
      return
    }

    // 计算各分类进度
    const summary = currentTrip.categories.map(cat => {
      const checked = cat.items.filter(item => item.checked).length
      return {
        name: cat.name,
        progress: `${checked}/${cat.items.length}`
      }
    })

    const exportText = `
旅行行李清单 - ${currentTrip.name}
导出时间: ${new Date().toLocaleString()}

整体进度:
${summary.map(s => `${s.name}: ${s.progress}`).join('\n')}

详细清单:
${currentTrip.categories.map(cat => `
【${cat.name}】
${cat.items.map(item => `${item.checked ? '✅' : '⬜'} ${item.name}${item.note ? '（' + item.note + '）' : ''}`).join('\n')}`).join('\n')}
    `.trim()

    wx.setClipboardData({
      data: exportText,
      success: () => {
        wx.showModal({
          title: '导出成功',
          content: '清单数据已复制到剪贴板，您可以粘贴保存到其他地方',
          showCancel: false
        })
      }
    })
  },

  // 导入数据
  importData() {
    wx.showModal({
      title: '导入数据',
      content: '请粘贴之前导出的清单数据',
      editable: true,
      placeholderText: '粘贴数据...',
      success: (res) => {
        if (res.confirm && res.content) {
          wx.showToast({
            title: '暂不支持导入',
            icon: 'none'
          })
        }
      }
    })
  },

  // 显示关于弹窗
  showAbout() {
    this.setData({
      showAboutDialog: true
    })
  },

  // 隐藏关于弹窗
  hideAboutDialog() {
    this.setData({
      showAboutDialog: false
    })
  },

  // 阻止事件冒泡
  stopPropagation() {},

  // 意见反馈
  showFeedback() {
    wx.showModal({
      title: '意见反馈',
      content: '感谢您的使用！如有任何问题或建议，欢迎通过以下方式联系我们：\n\n邮箱: feedback@travel-list.com\n微信: travellist-support',
      showCancel: false,
      confirmText: '我知道了'
    })
  }
})
