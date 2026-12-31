# Top-level Makefile for the OR book series.
# Books live under Intro-Math-Programming/baseText/book/.

BOOK_DIR := Intro-Math-Programming/baseText/book
BOOKS    := book1-main
# Append book2-main here when ready:
# BOOKS  := book1-main book2-main

.PHONY: all check list-products clean $(BOOKS)

all: $(BOOKS)
	@echo "############################"
	@echo "#### Available products ####"
	@echo "############################"
	@$(MAKE) --no-print-directory list-products

# Release and CI builds include Book 1's structure and reference checks.
book1-main:
	bash $(BOOK_DIR)/build-book1.command

# Used by CI to discover artifacts.
list-products:
	@for b in $(BOOKS); do echo $(BOOK_DIR)/$$b.pdf; done

# CI entry point.
check: all

clean:
	cd $(BOOK_DIR) && latexmk -C
