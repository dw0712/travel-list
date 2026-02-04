// pages/category/category.js
Page({
  data: {
    categoryId: '',
    currentCategoryId: '',
    categoryInfo: {},
    items: [],
    categoryProgress: {
      total: 0,
      checked: 0
    },
    showAddDialog: false,
    showDeleteDialog: false,
    deleteTarget: null,
    newItem: {
      name: '',
      note: ''
    },
    // 新增：类别菜单相关数据
    menuExpanded: false,
    allCategories: [],
    currentCategoryName: '',
    currentCategoryIcon: '',
    currentCategoryProgress: {
      checked: 0,
      total: 0
    },
    // 新增：触摸滑动相关数据
    startX: 0,
    startTranslateX: 0,
    currentSwipeIndex: -1
  },

  onLoad(options) {
    // 优先从 URL 参数获取 categoryId，如果没有则从本地存储获取
    let categoryId = options.id

    if (!categoryId) {
      // 从本地存储获取目标分类 ID
      categoryId = wx.getStorageSync('targetCategoryId') || 'cert'
      // 清除存储的 ID
      wx.removeStorageSync('targetCategoryId')
    }

    this.setData({ categoryId })
    this.loadCategoryData(categoryId)
  },

  onShow() {
    // 检查是否有新的目标分类 ID（用于从首页跳转后更新显示）
    const targetCategoryId = wx.getStorageSync('targetCategoryId')
    if (targetCategoryId && targetCategoryId !== this.data.categoryId) {
      wx.removeStorageSync('targetCategoryId')
      this.setData({ categoryId: targetCategoryId })
      this.loadCategoryData(targetCategoryId)
    } else {
      // 重新加载当前分类数据以更新进度
      this.loadCategoryData(this.data.categoryId)
    }
  },

  // 加载分类数据
  loadCategoryData(categoryId) {
    const currentTrip = wx.getStorageSync('currentTrip')
    if (currentTrip && currentTrip.categories) {
      const category = currentTrip.categories.find(c => c.id === categoryId)
      if (category) {
        const categoryInfo = {
          id: category.id,
          name: category.name,
          icon: this.getCategoryIcon(category.id)
        }

        const progress = this.calculateProgress(category.items)

        // 加载所有分类及其进度
        const allCategories = currentTrip.categories.map(cat => {
          const catProgress = this.calculateProgress(cat.items)
          return {
            id: cat.id,
            name: cat.name,
            icon: this.getCategoryIcon(cat.id),
            checked: catProgress.checked,
            total: catProgress.total
          }
        })

        this.setData({
          categoryInfo,
          items: category.items,
          categoryProgress: progress,
          currentCategoryId: categoryId,
          currentCategoryName: category.name,
          currentCategoryIcon: this.getCategoryIcon(category.id),
          currentCategoryProgress: progress,
          allCategories: allCategories
        })
      }
    }
  },

  // 计算进度
  calculateProgress(items) {
    return {
      total: items.length,
      checked: items.filter(item => item.checked).length
    }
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

  // 切换菜单展开/收起
  toggleMenu() {
    this.setData({
      menuExpanded: !this.data.menuExpanded
    })
  },

  // 选择分类
  selectCategory(e) {
    const categoryId = e.currentTarget.dataset.id

    if (categoryId === this.data.categoryId) {
      // 点击当前分类，只收起菜单
      this.setData({
        menuExpanded: false
      })
      return
    }

    // 切换到新分类
    this.setData({
      categoryId: categoryId,
      menuExpanded: false
    })

    this.loadCategoryData(categoryId)
  },

  // 触摸开始
  touchStart(e) {
    const touch = e.touches[0]
    const index = e.currentTarget.dataset.index
    const items = this.data.items
    const currentTranslateX = items[index].translateX || 0

    this.setData({
      startX: touch.clientX,
      startTranslateX: currentTranslateX,
      currentSwipeIndex: index
    })
  },

  // 触摸移动
  touchMove(e) {
    const touch = e.touches[0]
    const index = e.currentTarget.dataset.index
    const moveX = touch.clientX - this.data.startX
    const startTranslateX = this.data.startTranslateX || 0
    const items = this.data.items

    // 计算新的平移位置
    let newTranslateX = startTranslateX + moveX

    // 限制范围：只能在 0 到 -120 之间
    if (newTranslateX > 0) {
      newTranslateX = 0
    } else if (newTranslateX < -120) {
      newTranslateX = -120
    }

    // 重置其他项的位置
    items.forEach((item, i) => {
      if (i !== index) {
        item.translateX = 0
      } else {
        item.translateX = newTranslateX
      }
    })

    this.setData({
      items: items
    })
  },

  // 触摸结束
  touchEnd(e) {
    const index = e.currentTarget.dataset.index
    const items = this.data.items
    const currentItem = items[index]

    if (!currentItem) return

    // 根据最终位置决定吸附到哪边
    if (currentItem.translateX <= -60) {
      // 滑动超过一半，完全显示删除按钮
      items[index].translateX = -120
    } else {
      // 滑动不足一半或向右滑动，恢复原位
      items[index].translateX = 0
    }

    this.setData({
      items: items
    })
  },

  // 重置所有滑动状态
  resetAllSwipes(e) {
    // 检查是否有滑动的项
    const hasSwiped = this.data.items.some(item => item.translateX && item.translateX !== 0)

    if (hasSwiped) {
      const items = this.data.items
      items.forEach(item => {
        item.translateX = 0
      })

      this.setData({
        items: items
      })
    }
  },

  // 返回首页
  goBack() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 切换勾选状态
  toggleCheck(e) {
    const index = e.currentTarget.dataset.index
    const items = this.data.items
    items[index].checked = !items[index].checked
    // 重置滑动位置
    items[index].translateX = 0

    const progress = this.calculateProgress(items)

    this.setData({
      items,
      categoryProgress: progress,
      currentCategoryProgress: progress
    })

    // 更新 allCategories 中的进度
    this.updateAllCategoriesProgress()

    this.saveData()
  },

  // 更新所有分类的进度显示
  updateAllCategoriesProgress() {
    const currentTrip = wx.getStorageSync('currentTrip')
    if (currentTrip && currentTrip.categories) {
      const allCategories = currentTrip.categories.map(cat => {
        const catProgress = this.calculateProgress(cat.items)
        return {
          id: cat.id,
          name: cat.name,
          icon: this.getCategoryIcon(cat.id),
          checked: catProgress.checked,
          total: catProgress.total
        }
      })

      this.setData({
        allCategories: allCategories
      })
    }
  },

  // 显示删除确认弹窗
  deleteItem(e) {
    const index = e.currentTarget.dataset.index
    const item = this.data.items[index]

    this.setData({
      deleteTarget: {
        index,
        id: item.id,
        name: item.name
      },
      showDeleteDialog: true
    })
  },

  // 隐藏删除确认弹窗
  hideDeleteDialog() {
    this.setData({
      showDeleteDialog: false,
      deleteTarget: null
    })
  },

  // 直接删除（用于滑动后的删除按钮）
  directDelete(e) {
    const index = e.currentTarget.dataset.index
    const items = this.data.items
    items.splice(index, 1)

    const progress = this.calculateProgress(items)

    this.setData({
      items,
      categoryProgress: progress,
      currentCategoryProgress: progress
    })

    // 更新所有分类的进度显示
    this.updateAllCategoriesProgress()

    this.saveData()
    wx.showToast({
      title: '删除成功',
      icon: 'success'
    })
  },

  // 确认删除
  confirmDelete() {
    if (!this.data.deleteTarget) return

    const index = this.data.deleteTarget.index
    const items = this.data.items
    items.splice(index, 1)

    const progress = this.calculateProgress(items)

    this.setData({
      items,
      categoryProgress: progress,
      currentCategoryProgress: progress,
      showDeleteDialog: false,
      deleteTarget: null
    })

    // 更新所有分类的进度显示
    this.updateAllCategoriesProgress()

    this.saveData()
    wx.showToast({
      title: '删除成功',
      icon: 'success'
    })
  },

  // 显示添加弹窗
  showAddDialog() {
    this.setData({
      showAddDialog: true,
      newItem: {
        name: '',
        note: ''
      }
    })
  },

  // 隐藏添加弹窗
  hideAddDialog() {
    this.setData({
      showAddDialog: false,
      newItem: {
        name: '',
        note: ''
      }
    })
  },

  // 阻止事件冒泡
  stopPropagation() {},

  // 物品名称输入
  onNameInput(e) {
    this.setData({
      'newItem.name': e.detail.value
    })
  },

  // 补充说明输入
  onNoteInput(e) {
    this.setData({
      'newItem.note': e.detail.value
    })
  },

  // 确认添加
  confirmAdd() {
    const { name, note } = this.data.newItem

    if (!name || name.trim() === '') {
      wx.showToast({
        title: '请输入物品名称',
        icon: 'none'
      })
      return
    }

    const items = this.data.items
    const newItem = {
      id: Date.now(),
      name: name.trim(),
      note: note.trim(),
      checked: false
    }

    items.push(newItem)

    const progress = this.calculateProgress(items)

    this.setData({
      items,
      categoryProgress: progress,
      currentCategoryProgress: progress,
      showAddDialog: false,
      newItem: {
        name: '',
        note: ''
      }
    })

    // 更新所有分类的进度显示
    this.updateAllCategoriesProgress()

    this.saveData()

    wx.showToast({
      title: '添加成功',
      icon: 'success'
    })
  },

  // 保存数据
  saveData() {
    const currentTrip = wx.getStorageSync('currentTrip')
    if (currentTrip && currentTrip.categories) {
      const categoryIndex = currentTrip.categories.findIndex(
        c => c.id === this.data.categoryId
      )

      if (categoryIndex !== -1) {
        currentTrip.categories[categoryIndex].items = this.data.items
        wx.setStorageSync('currentTrip', currentTrip)
      }
    }
  }
})
