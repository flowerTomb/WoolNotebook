<script>
import { initCloud } from '@/utils/cloud'
import { useUser } from '@/store/user'

export default {
  async onLaunch() {
    // 初始化微信云开发（仅微信小程序端生效）
    initCloud()
    // 静默登录，获取 openid 作为用户唯一标识
    await useUser().login()
  },
  onShow() {},
  onHide() {}
}
</script>

<style lang="scss">
@import './styles/common.scss';
</style>
