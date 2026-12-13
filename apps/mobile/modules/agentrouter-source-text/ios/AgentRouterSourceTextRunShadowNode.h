#pragma once

#include <react/renderer/components/AgentRouterSourceTextSpec/EventEmitters.h>
#include <react/renderer/components/AgentRouterSourceTextSpec/Props.h>
#include <react/renderer/components/AgentRouterSourceTextSpec/States.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>

namespace facebook::react {
extern const char AgentRouterSourceTextRunComponentName[];

using AgentRouterSourceTextRunShadowNode =
    ConcreteViewShadowNode<AgentRouterSourceTextRunComponentName, AgentRouterSourceTextRunProps,
                           AgentRouterSourceTextRunEventEmitter, AgentRouterSourceTextRunState>;
} // namespace facebook::react
