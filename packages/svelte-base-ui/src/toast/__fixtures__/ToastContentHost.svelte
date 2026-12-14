<script lang="ts">
  import { Toast } from '../index.js';
  import ToastContentInner from './ToastContentInner.svelte';
</script>

<Toast.Provider>
  <ToastContentInner />
</Toast.Provider>
