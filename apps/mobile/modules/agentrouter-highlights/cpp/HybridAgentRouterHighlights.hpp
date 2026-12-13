#pragma once

#include "HybridAgentRouterHighlightsSpec.hpp"

namespace margelo::nitro::agentrouterhighlights {

class HybridAgentRouterHighlights : public HybridAgentRouterHighlightsSpec {
public:
  HybridAgentRouterHighlights() : HybridObject(TAG) {}

  std::optional<std::shared_ptr<ArrayBuffer>> tokenize(SourceText source,
                                                       double language) override;
};

} // namespace margelo::nitro::agentrouterhighlights
