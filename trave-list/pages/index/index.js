// pages/index/index.js
const app = getApp()

Page({
  data: {
    categories: [],
    currentTrip: null,
    overallProgress: {
      total: 0,
      checked: 0,
      percent: 0
    }
  },

  onLoad() {
    console.log('首页 onLoad')
    this.loadData()
  },

  onShow() {
    console.log('首页 onShow')
    this.loadData()
  },

  // 加载数据
  loadData() {
    const currentTrip = wx.getStorageSync('currentTrip')
    console.log('加载数据 - currentTrip:', currentTrip)
    if (currentTrip && currentTrip.categories) {
      this.calculateProgress(currentTrip.categories)
      this.setData({
        currentTrip: currentTrip
      })
    } else {
      console.log('没有找到 currentTrip 数据')
    }
  },

  // 计算进度
  calculateProgress(categories) {
    let total = 0
    let checked = 0
    const categoryStats = []

    categories.forEach(category => {
      const categoryTotal = category.items.length
      const categoryChecked = category.items.filter(item => item.checked).length

      total += categoryTotal
      checked += categoryChecked

      categoryStats.push({
        id: category.id,
        name: category.name,
        icon: this.getCategoryIcon(category.id),
        total: categoryTotal,
        checked: categoryChecked
      })
    })

    const percent = total > 0 ? Math.round((checked / total) * 100) : 0

    this.setData({
      categories: categoryStats,
      overallProgress: {
        total,
        checked,
        percent
      }
    })
  },

  // 获取分类图标
  getCategoryIcon(categoryId) {
    const iconMap = {
      'cert': '📄',
      'clothing': '👔',
      'toiletries': '🧴',
      'electronics': '📱',
      'medicine': '💊',
      'other': '📦'
    }
    return iconMap[categoryId] || '📋'
  },

  // 跳转到分类页面
  goToCategory(e) {
    const categoryId = e.currentTarget.dataset.id
    console.log('点击分类:', categoryId)

    // 将 categoryId 存储到本地，用于页面跳转后获取
    wx.setStorageSync('targetCategoryId', categoryId)

    // 使用 switchTab 跳转到 TabBar 页面
    wx.switchTab({
      url: '/pages/category/category',
      fail: (err) => {
        console.error('页面跳转失败:', err)
        wx.showToast({
          title: '页面跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 编辑行程
  editTrip() {
    wx.showModal({
      title: '编辑行程',
      editable: true,
      placeholderText: this.data.currentTrip.name,
      success: (res) => {
        if (res.confirm && res.content) {
          const trip = this.data.currentTrip
          trip.name = res.content
          wx.setStorageSync('currentTrip', trip)
          this.setData({
            currentTrip: trip
          })
        }
      }
    })
  }
})
