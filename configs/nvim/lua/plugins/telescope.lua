return {
  "nvim-telescope/telescope.nvim",
  keys = {
    {
      "<leader>fF",
      function()
        require("telescope.builtin").find_files({
          no_ignore = true,
          hidden = true,
        })
      end,
      desc = "Find Files (no ignore)",
    },
  },
}
