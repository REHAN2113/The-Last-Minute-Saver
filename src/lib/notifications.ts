export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    // In many iframe/sandbox situations, requestPermission might be undefined or block access
    if (typeof Notification === 'undefined' || !Notification.requestPermission) return false;
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (err) {
    console.warn("Notification requestPermission threw or failed:", err);
    return false;
  }
};

export const sendNotification = (
  title: string, 
  body: string, 
  urgency: 'low' | 'medium' | 'high'
) => {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (typeof Notification === 'undefined') return;
    
    // Check permission inside a try-catch since Notification.permission may throw in strict sandboxes
    let permission: string = 'denied';
    try {
      permission = Notification.permission;
    } catch (e) {
      console.warn("Accessing Notification.permission threw error in sandbox:", e);
      return;
    }
    
    if (permission !== 'granted') return;
    
    const notification = new Notification(title, {
      body,
      tag: `lifesaver-${urgency}`,
      requireInteraction: urgency === 'high',  // stays until dismissed for high-urgency rescue events
    });
    
    notification.onclick = () => {
      try {
        window.focus();
      } catch (e) {}
      notification.close();
    };
  } catch (err) {
    console.error("Failed to display native notification:", err);
  }
};

