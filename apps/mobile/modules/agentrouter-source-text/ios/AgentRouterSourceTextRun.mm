#import "AgentRouterSourceTextRun.h"
#import <React/RCTFabricComponentsPlugins.h>
#import "AgentRouterSourceTextRunComponentDescriptor.h"
#import <react/renderer/components/AgentRouterSourceTextSpec/Props.h>
#import <react/renderer/components/AgentRouterSourceTextSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

@interface AgentRouterSourceTextRun () <RCTAgentRouterSourceTextRunViewProtocol>

@end

@implementation AgentRouterSourceTextRun {
  NSString *_text;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider {
  return concreteComponentDescriptorProvider<
      AgentRouterSourceTextRunComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps =
        std::make_shared<const AgentRouterSourceTextRunProps>();
    _props = defaultProps;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props
           oldProps:(Props::Shared const &)oldProps {
  const auto &oldViewProps =
      *std::static_pointer_cast<AgentRouterSourceTextRunProps const>(_props);
  const auto &newViewProps =
      *std::static_pointer_cast<AgentRouterSourceTextRunProps const>(props);

  if (newViewProps.text != oldViewProps.text) {
    NSString *text = [NSString stringWithUTF8String:newViewProps.text.c_str()];
    _text = text;
  }

  [super updateProps:props oldProps:oldProps];
}

+ (BOOL)shouldBeRecycled {
  return NO;
}

Class<RCTComponentViewProtocol> AgentRouterSourceTextRunCls(void) {
  return AgentRouterSourceTextRun.class;
}

@end
