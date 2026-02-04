// app.js
App({
  onLaunch() {
    // 初始化云开发环境
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'cloud1-5g5c6uhqff6bc278',
        traceUser: true,
      });
    }

    // 检查并初始化本地存储
    this.initLocalData();
  },

  // 初始化本地数据
  initLocalData() {
    const categories = wx.getStorageSync('categories');
    if (!categories) {
      // 初始化默认分类数据
      const defaultCategories = this.getDefaultCategories();
      wx.setStorageSync('categories', defaultCategories);
    }

    // 初始化当前行程
    const currentTrip = wx.getStorageSync('currentTrip');
    if (!currentTrip) {
      wx.setStorageSync('currentTrip', {
        id: Date.now(),
        name: '我的旅行',
        createTime: new Date().toISOString(),
        categories: JSON.parse(JSON.stringify(this.getDefaultCategories()))
      });
    }
  },

  // 获取默认分类数据
  getDefaultCategories() {
    return [
      {
        id: 'cert',
        name: '证件类',
        icon: 'cert',
        items: [
          { id: 1, name: '身份证', note: '', checked: false },
          { id: 2, name: '护照/港澳通行证', note: '检查有效期', checked: false },
          { id: 3, name: '银行卡', note: '信用/储蓄', checked: false },
          { id: 4, name: '现金', note: '当地+人民币备用，留意国外落地签携带现金规则', checked: false },
          { id: 5, name: '驾驶证', note: '', checked: false },
          { id: 6, name: '笔', note: '填出入境卡', checked: false },
          { id: 7, name: '本', note: '记录行程', checked: false },
          { id: 8, name: '机票、当地交通票', note: '', checked: false },
          { id: 9, name: '酒店预订单及复印件', note: '', checked: false },
          { id: 10, name: '当地景点门票', note: '个别门票需要打印纸质版', checked: false },
          { id: 11, name: '保险单扫描件', note: '', checked: false },
          { id: 12, name: '紧急联系信息', note: '最好是中英文合版', checked: false },
          { id: 13, name: '护照及身份证复印件、2寸照片一张', note: '避免护照丢失', checked: false }
        ]
      },
      {
        id: 'clothing',
        name: '衣物类',
        icon: 'clothing',
        items: [
          { id: 1, name: '内衣裤', note: '建议多备几套', checked: false },
          { id: 2, name: '外套', note: '根据天气准备', checked: false },
          { id: 3, name: '睡衣', note: '', checked: false },
          { id: 4, name: '鞋子', note: '舒适为主', checked: false },
          { id: 5, name: '袜子', note: '多备几双', checked: false },
          { id: 6, name: '帽子', note: '防晒/保暖', checked: false }
        ]
      },
      {
        id: 'toiletries',
        name: '洗漱用品类',
        icon: 'toiletries',
        items: [
          { id: 1, name: '牙刷', note: '', checked: false },
          { id: 2, name: '牙膏', note: '旅行装', checked: false },
          { id: 3, name: '洗发水', note: '旅行装', checked: false },
          { id: 4, name: '毛巾', note: '', checked: false },
          { id: 5, name: '化妆品', note: '根据个人需求', checked: false },
          { id: 6, name: '剃须刀', note: '', checked: false },
          { id: 7, name: '护肤品', note: '保湿/防晒', checked: false }
        ]
      },
      {
        id: 'electronics',
        name: '电子设备类',
        icon: 'electronics',
        items: [
          { id: 1, name: '手机', note: '', checked: false },
          { id: 2, name: '充电器', note: '手机/平板等', checked: false },
          { id: 3, name: '充电宝', note: '注意容量限制', checked: false },
          { id: 4, name: '耳机', note: '', checked: false },
          { id: 5, name: '相机', note: '可选', checked: false },
          { id: 6, name: 'SD卡/存储卡', note: '备用', checked: false },
          { id: 7, name: '转换插头', note: '出国必备', checked: false }
        ]
      },
      {
        id: 'medicine',
        name: '药物类',
        icon: 'medicine',
        items: [
          { id: 1, name: '感冒药', note: '', checked: false },
          { id: 2, name: '创可贴', note: '', checked: false },
          { id: 3, name: '晕车药', note: '', checked: false },
          { id: 4, name: '止痛药', note: '', checked: false },
          { id: 5, name: '肠胃药', note: '', checked: false },
          { id: 6, name: '个人处方药', note: '随身携带', checked: false }
        ]
      },
      {
        id: 'other',
        name: '其他类',
        icon: 'other',
        items: [
          { id: 1, name: '雨伞', note: '', checked: false },
          { id: 2, name: '水杯', note: '', checked: false },
          { id: 3, name: '零食', note: '路上吃', checked: false },
          { id: 4, name: '书籍', note: '消遣', checked: false },
          { id: 5, name: '口罩', note: '备用', checked: false },
          { id: 6, name: '纸巾/湿巾', note: '', checked: false }
        ]
      }
    ];
  },

  globalData: {
    userInfo: null
  }
});
