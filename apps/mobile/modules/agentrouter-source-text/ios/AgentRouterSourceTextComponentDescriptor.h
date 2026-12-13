#pragma once

#include "AgentRouterSourceTextShadowNode.h"

#include <react/renderer/componentregistry/ComponentDescriptorProviderRegistry.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace facebook::react {
using AgentRouterSourceTextComponentDescriptor =
    ConcreteComponentDescriptor<AgentRouterSourceTextShadowNode>;

void AgentRouterSourceTextSpec_registerComponentDescriptorsFromCodegen(
    std::shared_ptr<const ComponentDescriptorProviderRegistry> registry);
} // namespace facebook::react
