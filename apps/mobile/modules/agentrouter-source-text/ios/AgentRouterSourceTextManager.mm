#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>

@interface AgentRouterSourceTextManager : RCTViewManager
@end

@implementation AgentRouterSourceTextManager

RCT_EXPORT_MODULE(AgentRouterSourceText)

- (UIView *)view {
  return [[UIView alloc] init];
}

@end

@interface AgentRouterSourceTextRunManager : RCTViewManager
@end

@implementation AgentRouterSourceTextRunManager

RCT_EXPORT_MODULE(AgentRouterSourceTextRun)

- (UIView *)view {
  return nil;
}

@end
