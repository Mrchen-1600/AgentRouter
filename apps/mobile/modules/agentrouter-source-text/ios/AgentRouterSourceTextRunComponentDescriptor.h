#pragma once

#include "AgentRouterSourceTextRunShadowNode.h"

#include <react/renderer/componentregistry/ComponentDescriptorProviderRegistry.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace facebook::react {
using AgentRouterSourceTextRunComponentDescriptor =
    ConcreteComponentDescriptor<AgentRouterSourceTextRunShadowNode>;

void AgentRouterSourceTextRunSpec_registerComponentDescriptorsFromCodegen(
    std::shared_ptr<const ComponentDescriptorProviderRegistry> registry);
} // namespace facebook::react
